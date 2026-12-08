// ============================================================
// Yantrz — Resources API (Validated, Role-Enforced & Sanitized)
// ============================================================

import { NextResponse } from 'next/server';
import { can } from '@/lib/permissions';
import { getSessionUser, sanitizeResourceForResponse } from '@/lib/server-auth';
import { getServerDB, patchServerDB } from '@/lib/server-store';
import { Resource } from '@/lib/types';
import { validateResourcePayload } from '@/lib/validation';

export async function GET() {
  try {
    const [db, sessionUser] = await Promise.all([getServerDB(), getSessionUser()]);
    return NextResponse.json({
      resources: db.resources.map((r) =>
        sanitizeResourceForResponse(r, sessionUser?.role || null)
      ),
      source: 'server',
    });
  } catch {
    return NextResponse.json({ error: 'Failed to load resources.' }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const sessionUser = await getSessionUser();
    if (!sessionUser) {
      return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
    }

    if (!can(sessionUser, 'manage_resource')) {
      return NextResponse.json(
        { error: 'Forbidden: Only owners, managers, or admins can list equipment.' },
        { status: 403 }
      );
    }

    const body = (await req.json().catch(() => null)) as { resource?: unknown } | null;
    const validation = validateResourcePayload(body?.resource, false);
    if (!validation.ok) {
      return NextResponse.json({ error: validation.error }, { status: validation.status });
    }

    const incoming = validation.data as Resource;
    const resource: Resource = {
      ...incoming,
      owner_id: sessionUser.role === 'admin' && incoming.owner_id ? incoming.owner_id : sessionUser.id,
    };

    const db = await getServerDB();
    if (db.resources.some((r) => r.id === resource.id)) {
      return NextResponse.json(
        { error: `Resource ${resource.id} already exists.` },
        { status: 409 }
      );
    }

    await patchServerDB({ resources: [resource, ...db.resources] });
    return NextResponse.json({
      resource: sanitizeResourceForResponse(resource, sessionUser.role),
      source: 'server',
    });
  } catch {
    return NextResponse.json({ error: 'Failed to create resource.' }, { status: 500 });
  }
}
