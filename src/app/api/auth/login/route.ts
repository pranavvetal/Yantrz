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
    // Use IP or a more stable identifier if available, avoid trusting raw headers for rate limiting
    const clientIp = req.headers.get('x-real-ip') || req.headers.get('x-forwarded-for')?.split(',')[0].trim() || 'unknown-ip';
    const rateKey = `${clientIp}:${email}`;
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

    // We create a copy to avoid mutating the db variable directly
    let currentUser = { ...user };
    let usersSnapshot = [...db.users];

    // Ensure seeded demo accounts get a scrypt hash on first login if not yet hashed
    if (!currentUser.password_hash) {
      if (currentUser.id.startsWith('usr-demo-')) {
        const seededHash = hashPassword(DEMO_ACCOUNT_DEFAULT_PASSWORD);
        currentUser = { ...currentUser, password_hash: seededHash };
        usersSnapshot = db.users.map((u, idx) => (idx === userIndex ? currentUser : u));
        await patchServerDB({ users: usersSnapshot as User[] });
        if (!verifyPassword(password, seededHash)) {
          return NextResponse.json({ error: 'Invalid email or password.' }, { status: 401 });
        }
      } else {
        return NextResponse.json({ error: 'Invalid email or password.' }, { status: 401 });
      }
    } else if (!verifyPassword(password, currentUser.password_hash)) {
      return NextResponse.json({ error: 'Invalid email or password.' }, { status: 401 });
    }

    const res = NextResponse.json({ user: sanitizeUserForResponse(currentUser) });
    setSessionCookie(res, currentUser);
    return res;
  } catch {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
