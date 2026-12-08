// ============================================================
// Yantrz — Booking Engine & Audit Ledger Tests
// ============================================================

import { describe, it, expect } from 'vitest';
import {
  computeWaitlistPosition,
  exceedsDailyQuota,
} from '../src/lib/algorithms';
import {
  evaluateBookingRequest,
  intervalsOverlap,
} from '../src/lib/booking-engine';
import { computeEntryHash, verifyAuditChain } from '../src/lib/audit';

describe('Fair-Use Quotas & Conflict Detection', () => {
  it('enforces daily quota cap', () => {
    expect(exceedsDailyQuota(1, 2)).toBe(false);
    expect(exceedsDailyQuota(2, 2)).toBe(true);
  });

  it('detects overlapping booking intervals correctly', () => {
    const aStart = new Date('2026-11-01T10:00:00Z');
    const aEnd = new Date('2026-11-01T12:00:00Z');
    const bStart = new Date('2026-11-01T11:00:00Z');
    const bEnd = new Date('2026-11-01T13:00:00Z');
    const cStart = new Date('2026-11-01T12:00:00Z');
    const cEnd = new Date('2026-11-01T14:00:00Z');

    expect(intervalsOverlap(aStart, aEnd, bStart, bEnd)).toBe(true);
    expect(intervalsOverlap(aStart, aEnd, cStart, cEnd)).toBe(false);
  });

  it('orders waitlist entries in FIFO order', () => {
    const existing = [
      { created_at: '2026-10-31T09:00:00Z' },
      { created_at: '2026-10-31T09:05:00Z' },
    ];
    expect(computeWaitlistPosition(existing)).toBe(3);
  });
});

describe('Booking Engine End-to-End Evaluation', () => {
  const mockDb = {
    badges: [],
    user_badges: [
      {
        id: 'ub-1',
        user_id: 'u-1',
        badge_id: 'badge-laser',
        issued_at: '2026-01-01',
        expires_at: '2028-01-01',
        verified: true,
      },
    ],
    groups: [],
    bookings: [],
    waitlist: [],
  };

  const mockUser: any = {
    id: 'u-1',
    role: 'student',
    trust_tier: 1,
    no_show_count: 0,
    weekly_booked_hours: 2,
    good_standing: true,
  };

  const mockResource: any = {
    id: 'res-1',
    name: 'Laser Cutter',
    status: 'available',
    is_active: true,
    hourly_rate: 15,
    max_per_day: 2,
    max_booking_hours: 4,
    operating_hours: { start: '08:00', end: '20:00' },
    required_badge_id: 'badge-laser',
    min_trust_tier: 1,
  };

  it('routes valid request to human review without auto-approving', () => {
    const futureDate = new Date(Date.now() + 86400000).toISOString().split('T')[0];
    const res = evaluateBookingRequest(
      mockDb,
      mockUser,
      mockResource,
      `${futureDate}T10:00:00Z`,
      `${futureDate}T12:00:00Z`,
      'course_project'
    );
    expect(res.outcome).toBe('pending_review');
    expect(res.explanation_code).toBe('PENDING_HUMAN_REVIEW');
  });
});

describe('Cryptographic SHA-256 Audit Chain', () => {
  it('computes deterministic hashes and detects payload tampering', async () => {
    const genesisPrev = '0000000000000000000000000000000000000000000000000000000000000000';
    const log1Data = {
      id: 'log-1',
      action: 'SYSTEM_GENESIS',
      entity: 'system',
      entity_id: 'genesis',
      performed_by: null,
      reason: 'Init',
      payload: { v: 1 },
      timestamp: '2026-10-31T00:00:00Z',
    };
    const hash1 = await computeEntryHash(genesisPrev, log1Data);
    const log1: any = { ...log1Data, prev_hash: genesisPrev, hash: hash1 };

    const validRes = await verifyAuditChain([log1]);
    expect(validRes.valid).toBe(true);

    const tamperedLog1 = { ...log1, reason: 'HACKED' };
    const tamperRes = await verifyAuditChain([tamperedLog1]);
    expect(tamperRes.valid).toBe(false);
    expect(tamperRes.broken_at).toBe('log-1');
  });
});
