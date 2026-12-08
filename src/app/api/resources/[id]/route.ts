// ============================================================
// Yantrz — Single Resource API (Validated & Role-Enforced)
// ============================================================

import { NextResponse } from 'next/server';
import { can } from '@/lib/permissions';
import { getSessionUser, sanitizeResourceForResponse } from '@/lib/server-auth';
import { getServerDB, patchServerDB } from '@/lib/server-store';
import { Resource } from '@/lib/types';
import { validateResourcePayload } from '@/lib/validation';

type Ctx = { params: Promise<{ id: string }> };

export async function PATCH(req: Request, { params }: Ctx) {
  try {
    const sessionUser = await getSessionUser();
    if (!sessionUser) {
      return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
    }

    const { id } = await params;
    const body = (await req.json().catch(() => null)) as { resource?: unknown } | null;
    const validation = validateResourcePayload(body?.resource, true);
    if (!validation.ok) {
      return NextResponse.json({ error: validation.error }, { status: validation.status });
    }

    const db = await getServerDB();
    const index = db.resources.findIndex((r) => r.id === id);
    if (index === -1) {
      return NextResponse.json({ error: `Resource ${id} not found.` }, { status: 404 });
    }

    const existing = db.resources[index];
    if (!can(sessionUser, 'manage_resource', existing)) {
      return NextResponse.json(
        { error: 'Forbidden: You do not have permission to edit this resource.' },
        { status: 403 }
      );
    }

    const updated: Resource = { ...existing, ...validation.data, id };
    const resources = db.resources.map((r) => (r.id === id ? updated : r));
    await patchServerDB({ resources });

    return NextResponse.json({
      resource: sanitizeResourceForResponse(updated, sessionUser.role),
      source: 'server',
    });
  } catch {
    return NextResponse.json({ error: 'Failed to update resource.' }, { status: 500 });
  }
}

export async function DELETE(_req: Request, { params }: Ctx) {
  try {
    const sessionUser = await getSessionUser();
    if (!sessionUser) {
      return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
    }

    const { id } = await params;
    const db = await getServerDB();
    const existing = db.resources.find((r) => r.id === id);
    if (!existing) {
      return NextResponse.json({ error: `Resource ${id} not found.` }, { status: 404 });
    }

    if (!can(sessionUser, 'manage_resource', existing)) {
      return NextResponse.json(
        { error: 'Forbidden: You do not have permission to delete this resource.' },
        { status: 403 }
      );
    }

    const resources = db.resources.filter((r) => r.id !== id);
    await patchServerDB({ resources });
    return NextResponse.json({ deleted: id, source: 'server' });
  } catch {
    return NextResponse.json({ error: 'Failed to delete resource.' }, { status: 500 });
  }
}
