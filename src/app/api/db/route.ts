// ============================================================
// Yantrz — Shared DB API (Validated, Role-Enforced & Sanitized)
// ============================================================

import { NextResponse } from 'next/server';
import { LabloopDB } from '@/lib/db';
import { can } from '@/lib/permissions';
import { STAFF_ROLES } from '@/lib/constants';
import { getSessionUser, sanitizeDBForResponse } from '@/lib/server-auth';
import { getServerDB, patchServerDB } from '@/lib/server-store';
import type { User } from '@/lib/types';
import { validateDBPatchPayload } from '@/lib/validation';

export async function GET() {
  try {
    const [db, sessionUser] = await Promise.all([getServerDB(), getSessionUser()]);
    return NextResponse.json({
      db: sanitizeDBForResponse(db, sessionUser),
      source: 'server',
    });
  } catch {
    return NextResponse.json({ error: 'Failed to load database.' }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const sessionUser = await getSessionUser();
    if (!sessionUser) {
      return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
    }

    const body = (await req.json().catch(() => null)) as { db?: Partial<LabloopDB> } | null;
    if (!body || typeof body !== 'object' || body.db === undefined) {
      return NextResponse.json(
        { error: 'Missing "db" patch object in request body.' },
        { status: 400 }
      );
    }

    const validation = validateDBPatchPayload(body.db);
    if (!validation.ok) {
      return NextResponse.json({ error: validation.error }, { status: validation.status });
    }

    const currentDb = await getServerDB();
    const patch = { ...body.db } as Partial<LabloopDB>;

    // 1. Resource mutations require manage_resource authority
    if (patch.resources) {
      if (!can(sessionUser, 'manage_resource')) {
        return NextResponse.json(
          { error: 'Forbidden: Insufficient permissions to modify resources.' },
          { status: 403 }
        );
      }
      // Preserve existing supervisor_pin if omitted in a partial UI update
      const existingById = new Map(currentDb.resources.map((r) => [r.id, r]));
      patch.resources = patch.resources.map((r) => {
        const prev = existingById.get(r.id);
        if (r.requires_supervisor && !r.supervisor_pin && prev?.supervisor_pin) {
          return { ...r, supervisor_pin: prev.supervisor_pin };
        }
        return r;
      });
    }

    // 2. Certificate approval/rejection requires verify_certificate authority
    if (patch.certificates) {
      const prevById = new Map(currentDb.certificates.map((c) => [c.id, c]));
      const hasStaffDecision = patch.certificates.some((c) => {
        const prev = prevById.get(c.id);
        if (!prev) return c.status !== 'pending';
        return prev.status !== c.status && (c.status === 'approved' || c.status === 'rejected');
      });
      if (hasStaffDecision && !can(sessionUser, 'verify_certificate')) {
        return NextResponse.json(
          { error: 'Forbidden: Only managers or admins can verify certificates.' },
          { status: 403 }
        );
      }
    }

    // 3. Badge grants require verify_certificate authority
    if (patch.user_badges && !can(sessionUser, 'verify_certificate')) {
      return NextResponse.json(
        { error: 'Forbidden: Only managers or admins can modify verified badges.' },
        { status: 403 }
      );
    }

    // 4. Preserve password_hash on users & prevent non-admin role escalation
    if (patch.users) {
      const prevUsers = new Map(
        currentDb.users.map((u) => [u.id, u as User & { password_hash?: string }])
      );
      for (const incoming of patch.users) {
        const prev = prevUsers.get(incoming.id);
        if (prev && prev.role !== incoming.role && sessionUser.role !== 'admin') {
          return NextResponse.json(
            { error: 'Forbidden: Only system admins can change user roles.' },
            { status: 403 }
          );
        }
      }
      patch.users = patch.users.map((u) => {
        const prev = prevUsers.get(u.id);
        return prev?.password_hash
          ? ({ ...u, password_hash: prev.password_hash } as User)
          : u;
      });
    }

    // 5. Booking approval/rejection requires approve_booking authority
    if (patch.bookings) {
      const prevBookings = new Map(currentDb.bookings.map((b) => [b.id, b]));
      for (const bk of patch.bookings) {
        const prev = prevBookings.get(bk.id);
        if (prev && prev.status !== bk.status && (bk.status === 'approved' || bk.status === 'rejected')) {
          const targetRes = currentDb.resources.find((r) => r.id === bk.resource_id);
          if (!can(sessionUser, 'approve_booking', targetRes)) {
            return NextResponse.json(
              { error: 'Forbidden: Only resource owners, managers, or admins can approve or reject bookings.' },
              { status: 403 }
            );
          }
        }
      }
    }

    // 6. Audit tampering/rewriting restricted to admins
    if (patch.audit_logs && !STAFF_ROLES.includes(sessionUser.role)) {
      const prevIds = new Set(currentDb.audit_logs.map((l) => l.id));
      const removedExisting = currentDb.audit_logs.some(
        (l) => !patch.audit_logs!.some((nl) => nl.id === l.id)
      );
      if (removedExisting && prevIds.size > 0) {
        return NextResponse.json(
          { error: 'Forbidden: Append-only audit logs cannot be deleted.' },
          { status: 403 }
        );
      }
    }

    const updated = await patchServerDB(patch);
    return NextResponse.json({
      db: sanitizeDBForResponse(updated, sessionUser),
      source: 'server',
    });
  } catch {
    return NextResponse.json({ error: 'Failed to persist database.' }, { status: 500 });
  }
}
