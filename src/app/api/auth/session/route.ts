// ============================================================
// Yantrz — Session Introspection API
// ============================================================

import { NextResponse } from 'next/server';
import { getSessionUser, sanitizeUserForResponse } from '@/lib/server-auth';

export async function GET() {
  try {
    const user = await getSessionUser();
    return NextResponse.json({
      user: user ? sanitizeUserForResponse(user) : null,
    });
  } catch {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
