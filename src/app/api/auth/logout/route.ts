// ============================================================
// Yantrz — Logout API (Clears httpOnly Session Cookie)
// ============================================================

import { NextResponse } from 'next/server';
import { clearSessionCookie } from '@/lib/server-auth';

export async function POST() {
  const res = NextResponse.json({ ok: true });
  clearSessionCookie(res);
  return res;
}
