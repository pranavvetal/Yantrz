// ============================================================
// Yantrz — Secure Registration API (scrypt Hash + httpOnly Cookie)
// ============================================================

import { NextResponse } from 'next/server';
import {
  hashPassword,
  sanitizeUserForResponse,
  setSessionCookie,
} from '@/lib/server-auth';
import { getServerDB, patchServerDB } from '@/lib/server-store';
import type { User } from '@/lib/types';
import { validateRegisterBody } from '@/lib/validation';

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => null);
    const parsed = validateRegisterBody(body);
    if (!parsed.ok) {
      return NextResponse.json({ error: parsed.error }, { status: parsed.status });
    }

    const { full_name, email, role, password } = parsed.data;
    const db = await getServerDB();
    const exists = db.users.some((u) => u.email.toLowerCase() === email);
    if (exists) {
      return NextResponse.json(
        { error: 'An account with this email already exists.' },
        { status: 409 }
      );
    }

    const newUser: User & { password_hash: string } = {
      id: `usr-${Date.now()}`,
      email,
      full_name,
      name: full_name,
      role,
      avatar_url: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150',
      trust_tier: role === 'researcher' || role === 'faculty' || role === 'owner' ? 2 : 1,
      no_show_count: 0,
      weekly_booked_hours: 0,
      on_time_returns: 5,
      clean_condition_reports: 5,
      open_incidents: 0,
      good_standing: true,
      created_at: new Date().toISOString(),
      password_hash: hashPassword(password),
    };

    await patchServerDB({ users: [newUser as User, ...db.users] });

    const res = NextResponse.json(
      { user: sanitizeUserForResponse(newUser) },
      { status: 201 }
    );
    setSessionCookie(res, newUser);
    return res;
  } catch {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
