// ============================================================
// Yantrz — Secure Login API (Rate-Limited + scrypt + httpOnly Cookie)
// ============================================================

import { NextResponse } from 'next/server';
import { DEMO_ACCOUNT_DEFAULT_PASSWORD } from '@/lib/constants';
import {
  checkLoginRateLimit,
  hashPassword,
  sanitizeUserForResponse,
  setSessionCookie,
  verifyPassword,
} from '@/lib/server-auth';
import { getServerDB, patchServerDB } from '@/lib/server-store';
import type { User } from '@/lib/types';
import { validateLoginBody } from '@/lib/validation';

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => null);
    const parsed = validateLoginBody(body);
    if (!parsed.ok) {
      return NextResponse.json({ error: parsed.error }, { status: parsed.status });
    }

    const { email, password } = parsed.data;
    const forwardedFor = req.headers.get('x-forwarded-for') || 'local';
    const rateKey = `${forwardedFor.split(',')[0].trim()}:${email}`;
    const limit = checkLoginRateLimit(rateKey);
    if (!limit.allowed) {
      return NextResponse.json(
        { error: `Too many login attempts. Try again in ${limit.retryAfterSec}s.` },
        { status: 429 }
      );
    }

    const db = await getServerDB();
    const userIndex = db.users.findIndex((u) => u.email.toLowerCase() === email);
    if (userIndex === -1) {
      return NextResponse.json({ error: 'Invalid email or password.' }, { status: 401 });
    }

    const user = db.users[userIndex] as User & { password_hash?: string };

    // Ensure seeded demo accounts get a scrypt hash on first login if not yet hashed
    if (!user.password_hash) {
      if (user.id.startsWith('usr-demo-')) {
        const seededHash = hashPassword(DEMO_ACCOUNT_DEFAULT_PASSWORD);
        const updatedUser = { ...user, password_hash: seededHash };
        const updatedUsers = db.users.map((u, idx) => (idx === userIndex ? updatedUser : u));
        await patchServerDB({ users: updatedUsers as User[] });
        if (!verifyPassword(password, seededHash)) {
          return NextResponse.json({ error: 'Invalid email or password.' }, { status: 401 });
        }
      } else {
        return NextResponse.json({ error: 'Invalid email or password.' }, { status: 401 });
      }
    } else if (!verifyPassword(password, user.password_hash)) {
      return NextResponse.json({ error: 'Invalid email or password.' }, { status: 401 });
    }

    const res = NextResponse.json({ user: sanitizeUserForResponse(user) });
    setSessionCookie(res, user);
    return res;
  } catch {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
