// ============================================================
// Yantrz — Server-Side Supervisor PIN Verification API
// ============================================================

import { NextResponse } from 'next/server';
import { STAFF_ROLES } from '@/lib/constants';
import { getSessionUser, verifyPinConstantTime } from '@/lib/server-auth';
import { getServerDB } from '@/lib/server-store';

export async function POST(req: Request) {
  try {
    const sessionUser = await getSessionUser();
    if (!sessionUser) {
      return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
    }

    const body = (await req.json().catch(() => null)) as {
      bookingId?: unknown;
      pin?: unknown;
    } | null;

    if (
      !body ||
      typeof body.bookingId !== 'string' ||
      !body.bookingId.trim() ||
      typeof body.pin !== 'string' ||
      !/^\d{4,6}$/.test(body.pin.trim())
    ) {
      return NextResponse.json(
        { error: 'Valid bookingId and 4–6 digit PIN are required.' },
        { status: 400 }
      );
    }

    const db = await getServerDB();
    const booking = db.bookings.find((b) => b.id === body.bookingId);
    if (!booking) {
      return NextResponse.json({ error: 'Booking not found.' }, { status: 404 });
    }

    const isStaff = STAFF_ROLES.includes(sessionUser.role);
    if (booking.user_id !== sessionUser.id && !isStaff) {
      return NextResponse.json({ error: 'Forbidden.' }, { status: 403 });
    }

    const resource = db.resources.find((r) => r.id === booking.resource_id);
    if (!resource) {
      return NextResponse.json({ error: 'Resource not found.' }, { status: 404 });
    }

    if (!resource.requires_supervisor) {
      return NextResponse.json({ verified: true });
    }

    const expectedPin = resource.supervisor_pin?.trim();
    if (!expectedPin || !verifyPinConstantTime(body.pin, expectedPin)) {
      return NextResponse.json(
        { error: 'Invalid Supervisor PIN.' },
        { status: 403 }
      );
    }

    return NextResponse.json({ verified: true });
  } catch {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
