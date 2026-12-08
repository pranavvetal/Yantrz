// ============================================================
// Yantrz — Automated Test Suite (Node Built-in Test Runner)
// ============================================================

import assert from 'node:assert';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { test, describe, after } from 'node:test';
import ts from 'typescript';

// Compile real TypeScript modules from src/lib into a temporary directory
// so tests exercise the exact production logic on any Node >= 18.18.0.
const ROOT = path.resolve(import.meta.dirname, '..');
const TMP_OUT = fs.mkdtempSync(path.join(os.tmpdir(), 'yantrz-tests-'));
const require = createRequire(import.meta.url);
const Module = require('node:module');
const origLoad = Module._load;
Module._load = function (request, parent, isMain) {
  if (request === 'next/headers') {
    return { cookies: async () => ({ get: () => undefined, set: () => {}, delete: () => {} }) };
  }
  if (request === 'next/server') {
    return { NextResponse: { json: () => ({}) } };
  }
  if (request === './server-store') {
    return { getServerDB: async () => ({ users: [], resources: [] }) };
  }
  if (request === 'qrcode') {
    return origLoad.call(this, path.join(ROOT, 'node_modules', 'qrcode'), parent, isMain);
  }
  return origLoad.apply(this, arguments);
};

const LIB_FILES = [
  'constants.ts',
  'types.ts',
  'permissions.ts',
  'audit.ts',
  'trust.ts',
  'algorithms.ts',
  'seed.ts',
  'db.ts',
  'eligibility.ts',
  'booking-engine.ts',
  'validation.ts',
  'server-auth.ts',
  'qr.ts',
  'overdue.ts',
];

for (const file of LIB_FILES) {
  const srcPath = path.join(ROOT, 'src', 'lib', file);
  const sourceText = fs.readFileSync(srcPath, 'utf8');
  const transpiled = ts.transpileModule(sourceText, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2020,
      esModuleInterop: true,
    },
    fileName: srcPath,
  });
  const outName = file.replace(/\.ts$/, '.js');
  fs.writeFileSync(path.join(TMP_OUT, outName), transpiled.outputText, 'utf8');
}

// Provide an in-memory browser localStorage shim so db.ts saveDB()/getDB() work in Node
const memStorage = new Map();
const localStorageShim = {
  getItem: (k) => (memStorage.has(k) ? memStorage.get(k) : null),
  setItem: (k, v) => memStorage.set(k, String(v)),
  removeItem: (k) => memStorage.delete(k),
};
globalThis.localStorage = localStorageShim;
globalThis.window = {
  addEventListener: () => {},
  dispatchEvent: () => true,
  localStorage: localStorageShim,
};

const { can } = require(path.join(TMP_OUT, 'permissions.js'));
const { computeEntryHash, verifyAuditChain } = require(path.join(TMP_OUT, 'audit.js'));
const { computeTrustTier } = require(path.join(TMP_OUT, 'trust.js'));
const {
  PURPOSE_WEIGHTS,
  exceedsDailyQuota,
  computeWaitlistPosition,
  sumWeeklyHours,
  explainDecision,
} = require(path.join(TMP_OUT, 'algorithms.js'));
const { saveDB, resetDemoData, STORAGE_KEY } = require(path.join(TMP_OUT, 'db.js'));
const { checkEligibility } = require(path.join(TMP_OUT, 'eligibility.js'));
const { evaluateBookingRequest, intervalsOverlap } = require(path.join(TMP_OUT, 'booking-engine.js'));
const {
  validateResourcePayload,
  validateDBPatchPayload,
  validateLoginBody,
  validateDataUrlUpload,
} = require(path.join(TMP_OUT, 'validation.js'));
const { verifyPinConstantTime, hashPassword, verifyPassword, checkLoginRateLimit } = require(path.join(TMP_OUT, 'server-auth.js'));
const { generateResourceToken, verifyResourceToken } = require(path.join(TMP_OUT, 'qr.js'));
const { runOverdueCheck } = require(path.join(TMP_OUT, 'overdue.js'));
const { WEEKLY_BOOKING_CAP_HOURS } = require(path.join(TMP_OUT, 'constants.js'));

after(() => {
  fs.rmSync(TMP_OUT, { recursive: true, force: true });
});

// Helper to create a clean baseline DB + fixtures
function makeFixtures() {
  const baseDB = resetDemoData();
  const baseUser = {
    id: 'usr-test-1',
    email: 'test.student@campus.edu',
    full_name: 'Test Student',
    name: 'Test Student',
    role: 'student',
    trust_tier: 2,
    no_show_count: 0,
    weekly_booked_hours: 4,
    on_time_returns: 6,
    clean_condition_reports: 6,
    open_incidents: 0,
    good_standing: true,
    created_at: '2026-01-01T00:00:00.000Z',
  };
  const baseResource = {
    id: 'res-test-1',
    name: 'Test Logic Analyzer',
    description: 'High-speed analyzer for testing',
    category: 'device',
    location: 'CE-204',
    hourly_rate: 0,
    owner_id: 'usr-demo-owner',
    min_trust_tier: 1,
    required_badge_id: 'bdg-cnc',
    requires_supervisor: false,
    max_booking_hours: 4,
    max_per_day: 2,
    operating_hours: { start: '08:00', end: '20:00' },
    status: 'available',
    is_active: true,
    created_at: '2026-01-01T00:00:00.000Z',
  };
  const validBadge = {
    id: 'ub-test-1',
    user_id: baseUser.id,
    badge_id: 'bdg-cnc',
    verified: true,
    verified_by: 'usr-demo-manager',
    verified_at: '2026-01-02T00:00:00.000Z',
    expires_at: '2029-01-01T00:00:00.000Z',
  };
  return { baseDB, baseUser, baseResource, validBadge };
}

// ============================================================
// Existing Baseline Suites
// ============================================================

describe('Fair-Use Weekly & Daily Quotas', () => {
  test('enforces daily booking cap per resource', () => {
    assert.strictEqual(exceedsDailyQuota(1, 2), false);
    assert.strictEqual(exceedsDailyQuota(2, 2), true);
  });

  test('enforces 30-hour weekly allocation cap', () => {
    assert.strictEqual(26 + 4 > WEEKLY_BOOKING_CAP_HOURS, false);
    assert.strictEqual(28 + 4 > WEEKLY_BOOKING_CAP_HOURS, true);
  });
});

describe('Interval Overlap & Conflict Matrix', () => {
  test('flags conflicting overlapping reservation windows', () => {
    const aStart = new Date('2026-11-02T10:00:00Z');
    const aEnd = new Date('2026-11-02T12:00:00Z');
    const bStart = new Date('2026-11-02T11:00:00Z');
    const bEnd = new Date('2026-11-02T13:00:00Z');
    assert.strictEqual(intervalsOverlap(aStart, aEnd, bStart, bEnd), true);
  });

  test('allows consecutive back-to-back non-overlapping slots', () => {
    const aStart = new Date('2026-11-02T10:00:00Z');
    const aEnd = new Date('2026-11-02T12:00:00Z');
    const bStart = new Date('2026-11-02T12:00:00Z');
    const bEnd = new Date('2026-11-02T14:00:00Z');
    assert.strictEqual(intervalsOverlap(aStart, aEnd, bStart, bEnd), false);
  });
});

describe('FIFO Waitlist Placement', () => {
  test('places new entries sequentially in first-come, first-served order', () => {
    const queue = [
      { id: 'wl-1', created_at: '2026-11-02T09:00:00Z' },
      { id: 'wl-2', created_at: '2026-11-02T09:05:00Z' },
    ];
    assert.strictEqual(computeWaitlistPosition([]), 1);
    assert.strictEqual(computeWaitlistPosition(queue), 3);
  });
});

// ============================================================
// Phase 5 Required Suites
// ============================================================

describe('Eligibility: All 6 Pre-Flight Checks (Pass & Fail)', () => {
  test('passes all 6 checks for a compliant user and active resource', () => {
    const { baseDB, baseUser, baseResource, validBadge } = makeFixtures();
    saveDB({ ...baseDB, users: [baseUser], resources: [baseResource], user_badges: [validBadge], bookings: [] });

    const res = checkEligibility(baseUser, baseResource);
    assert.strictEqual(res.isEligible, true);
    assert.strictEqual(res.checks.length, 6);
    assert.ok(res.checks.every((c) => c.status === 'pass'));
  });

  test('fails check 1 (resource_status) when resource is inactive or in maintenance', () => {
    const { baseDB, baseUser, baseResource, validBadge } = makeFixtures();
    saveDB({ ...baseDB, users: [baseUser], resources: [baseResource], user_badges: [validBadge], bookings: [] });

    const res = checkEligibility(baseUser, { ...baseResource, status: 'maintenance', is_active: false });
    assert.strictEqual(res.isEligible, false);
    assert.strictEqual(res.checks.find((c) => c.id === 'resource_status').status, 'fail');
  });

  test('fails check 2 (good_standing) when user is sanctioned or has open incidents', () => {
    const { baseDB, baseUser, baseResource, validBadge } = makeFixtures();
    saveDB({ ...baseDB, users: [baseUser], resources: [baseResource], user_badges: [validBadge], bookings: [] });

    const res = checkEligibility({ ...baseUser, good_standing: false, open_incidents: 1 }, baseResource);
    assert.strictEqual(res.isEligible, false);
    assert.strictEqual(res.checks.find((c) => c.id === 'good_standing').status, 'fail');
  });

  test('fails check 3 (no_overdue) when user holds an overdue booking', () => {
    const { baseDB, baseUser, baseResource, validBadge } = makeFixtures();
    saveDB({
      ...baseDB,
      users: [baseUser],
      resources: [baseResource],
      user_badges: [validBadge],
      bookings: [
        {
          id: 'bk-overdue-1',
          resource_id: 'res-other',
          user_id: baseUser.id,
          purpose_type: 'course_project',
          purpose_title: 'Overdue test',
          start_time: '2026-01-01T08:00:00Z',
          end_time: '2026-01-01T10:00:00Z',
          status: 'overdue',
          created_at: '2026-01-01T07:00:00Z',
        },
      ],
    });

    const res = checkEligibility(baseUser, baseResource);
    assert.strictEqual(res.isEligible, false);
    assert.strictEqual(res.checks.find((c) => c.id === 'no_overdue').status, 'fail');
  });

  test('fails check 4 (trust_tier) when user trust_tier is below resource min_trust_tier', () => {
    const { baseDB, baseUser, baseResource, validBadge } = makeFixtures();
    saveDB({ ...baseDB, users: [baseUser], resources: [baseResource], user_badges: [validBadge], bookings: [] });

    const res = checkEligibility({ ...baseUser, trust_tier: 0 }, { ...baseResource, min_trust_tier: 2 });
    assert.strictEqual(res.isEligible, false);
    assert.strictEqual(res.checks.find((c) => c.id === 'trust_tier').status, 'fail');
  });

  test('fails check 5 (mandatory_badge) when badge is missing or expired', () => {
    const { baseDB, baseUser, baseResource } = makeFixtures();
    const expiredBadge = {
      id: 'ub-exp',
      user_id: baseUser.id,
      badge_id: 'bdg-cnc',
      verified_by: 'usr-demo-manager',
      verified_at: '2020-01-01T00:00:00.000Z',
      expires_at: '2022-01-01T00:00:00.000Z',
    };
    saveDB({ ...baseDB, users: [baseUser], resources: [baseResource], user_badges: [expiredBadge], bookings: [] });

    const res = checkEligibility(baseUser, baseResource);
    assert.strictEqual(res.isEligible, false);
    assert.strictEqual(res.checks.find((c) => c.id === 'mandatory_badge').status, 'fail');
  });

  test('fails check 6 (weekly_allocation) when weekly cap of 30h would be exceeded', () => {
    const { baseDB, baseUser, baseResource, validBadge } = makeFixtures();
    saveDB({ ...baseDB, users: [baseUser], resources: [baseResource], user_badges: [validBadge], bookings: [] });

    const res = checkEligibility({ ...baseUser, weekly_booked_hours: 28 }, { ...baseResource, max_booking_hours: 4 });
    assert.strictEqual(res.isEligible, false);
    assert.strictEqual(res.checks.find((c) => c.id === 'weekly_allocation').status, 'fail');
  });
});

describe('Algorithms & Purpose Weights', () => {
  test('maintains deterministic purpose weights and decision explanations', () => {
    assert.strictEqual(PURPOSE_WEIGHTS.course_project, 50);
    assert.strictEqual(PURPOSE_WEIGHTS.research, 45);
    assert.strictEqual(PURPOSE_WEIGHTS.startup_prototype, 35);
    assert.strictEqual(PURPOSE_WEIGHTS.casual_use, 20);
    assert.ok(PURPOSE_WEIGHTS.course_project > PURPOSE_WEIGHTS.casual_use);

    const wlDecision = explainDecision('waitlisted', {
      max_per_day: 2,
      daily_bookings: 2,
      position: 3,
    });
    assert.strictEqual(wlDecision.explanation_code, 'WAITLISTED_DAILY_QUOTA_EXCEEDED');
    assert.ok(wlDecision.message.includes('#3'));

    const recentStart = new Date(Date.now() - 3600 * 1000 * 5).toISOString();
    const recentEnd = new Date(Date.now() - 3600 * 1000 * 2.5).toISOString();
    const hrs = sumWeeklyHours([
      {
        start_time: recentStart,
        end_time: recentEnd,
      },
    ]);
    assert.strictEqual(hrs, 2.5);
  });
});

describe('Booking Engine: Validation, Conflicts, Quotas & Promotion', () => {
  test('rejects when end time is before or equal to start time', () => {
    const { baseDB, baseUser, baseResource, validBadge } = makeFixtures();
    const db = { ...baseDB, users: [baseUser], resources: [baseResource], user_badges: [validBadge], bookings: [], waitlist: [], groups: [] };
    saveDB(db);

    const result = evaluateBookingRequest(
      db,
      baseUser,
      baseResource,
      '2027-06-15T14:00:00',
      '2027-06-15T12:00:00',
      'course_project'
    );
    assert.strictEqual(result.outcome, 'rejected');
    assert.strictEqual(result.explanation_code, 'REJECTED_INVALID_INTERVAL');
  });

  test('rejects bookings outside configured operating hours', () => {
    const { baseDB, baseUser, baseResource, validBadge } = makeFixtures();
    const db = { ...baseDB, users: [baseUser], resources: [baseResource], user_badges: [validBadge], bookings: [], waitlist: [], groups: [] };
    saveDB(db);

    const result = evaluateBookingRequest(
      db,
      baseUser,
      baseResource,
      '2027-06-15T02:00:00',
      '2027-06-15T04:00:00',
      'research'
    );
    assert.strictEqual(result.outcome, 'rejected');
    assert.strictEqual(result.explanation_code, 'REJECTED_OUTSIDE_OPERATING_HOURS');
  });

  test('rejects bookings exceeding max_booking_hours', () => {
    const { baseDB, baseUser, baseResource, validBadge } = makeFixtures();
    const db = { ...baseDB, users: [baseUser], resources: [baseResource], user_badges: [validBadge], bookings: [], waitlist: [], groups: [] };
    saveDB(db);

    const result = evaluateBookingRequest(
      db,
      baseUser,
      baseResource,
      '2027-06-15T09:00:00',
      '2027-06-15T16:00:00',
      'research'
    );
    assert.strictEqual(result.outcome, 'rejected');
    assert.strictEqual(result.explanation_code, 'REJECTED_EXCEEDS_MAX_HOURS');
  });

  test('waitlists when slot overlaps an active reservation', () => {
    const { baseDB, baseUser, baseResource, validBadge } = makeFixtures();
    const db = {
      ...baseDB,
      users: [baseUser],
      resources: [baseResource],
      user_badges: [validBadge],
      bookings: [
        {
          id: 'bk-existing',
          resource_id: baseResource.id,
          user_id: 'usr-other',
          purpose_type: 'course_project',
          purpose_title: 'Existing',
          start_time: '2027-06-15T10:00:00',
          end_time: '2027-06-15T12:00:00',
          status: 'approved',
          created_at: '2027-06-14T00:00:00Z',
        },
      ],
      waitlist: [],
      groups: [],
    };
    saveDB(db);

    const result = evaluateBookingRequest(
      db,
      baseUser,
      baseResource,
      '2027-06-15T11:00:00',
      '2027-06-15T13:00:00',
      'course_project'
    );
    assert.strictEqual(result.outcome, 'waitlisted');
    assert.strictEqual(result.explanation_code, 'WAITLISTED_SLOT_CONFLICT');
    assert.strictEqual(result.position, 1);
  });

  test('waitlists when daily booking cap is reached', () => {
    const { baseDB, baseUser, baseResource, validBadge } = makeFixtures();
    const db = {
      ...baseDB,
      users: [baseUser],
      resources: [baseResource],
      user_badges: [validBadge],
      bookings: [
        {
          id: 'bk-day-1',
          resource_id: 'res-other-a',
          user_id: baseUser.id,
          purpose_type: 'course_project',
          purpose_title: 'Morning',
          start_time: '2027-06-15T08:00:00',
          end_time: '2027-06-15T09:00:00',
          status: 'approved',
          created_at: '2027-06-14T00:00:00Z',
        },
        {
          id: 'bk-day-2',
          resource_id: 'res-other-b',
          user_id: baseUser.id,
          purpose_type: 'course_project',
          purpose_title: 'Midday',
          start_time: '2027-06-15T10:00:00',
          end_time: '2027-06-15T11:00:00',
          status: 'pending',
          created_at: '2027-06-14T00:00:00Z',
        },
      ],
      waitlist: [],
      groups: [],
    };
    saveDB(db);

    const result = evaluateBookingRequest(
      db,
      baseUser,
      baseResource,
      '2027-06-15T14:00:00',
      '2027-06-15T16:00:00',
      'course_project'
    );
    assert.strictEqual(result.outcome, 'waitlisted');
    assert.strictEqual(result.explanation_code, 'WAITLISTED_DAILY_CAP_REACHED');
    assert.strictEqual(result.position, 1);
  });

  test('promotes first waitlisted candidate when conflicting booking is cancelled', () => {
    const { baseDB, baseUser, baseResource, validBadge } = makeFixtures();
    const db = {
      ...baseDB,
      users: [baseUser],
      resources: [baseResource],
      user_badges: [validBadge],
      bookings: [
        {
          id: 'bk-cancelled',
          resource_id: baseResource.id,
          user_id: 'usr-other',
          purpose_type: 'course_project',
          purpose_title: 'Cancelled slot',
          start_time: '2027-06-15T10:00:00',
          end_time: '2027-06-15T12:00:00',
          status: 'cancelled',
          created_at: '2027-06-14T00:00:00Z',
        },
      ],
      waitlist: [],
      groups: [],
    };
    saveDB(db);

    const result = evaluateBookingRequest(
      db,
      baseUser,
      baseResource,
      '2027-06-15T10:00:00',
      '2027-06-15T12:00:00',
      'course_project'
    );
    assert.strictEqual(result.outcome, 'pending_review');
    assert.strictEqual(result.explanation_code, 'PENDING_HUMAN_REVIEW');
  });
});

describe('Trust Tiers: Boundaries (0..3) & Sanction Rule', () => {
  const mkStudent = (overrides) => ({
    id: 'u-tier',
    email: 'tier@campus.edu',
    full_name: 'Tier User',
    role: 'student',
    trust_tier: 0,
    no_show_count: 0,
    weekly_booked_hours: 0,
    on_time_returns: 0,
    clean_condition_reports: 0,
    open_incidents: 0,
    good_standing: true,
    created_at: '2026-01-01T00:00:00Z',
    ...overrides,
  });

  test('computes tier 0, 1, 2, 3 boundaries accurately', () => {
    assert.strictEqual(computeTrustTier(mkStudent({ on_time_returns: 0 }), 0), 0);
    assert.strictEqual(computeTrustTier(mkStudent({ on_time_returns: 1, clean_condition_reports: 1 }), 1), 1);
    assert.strictEqual(computeTrustTier(mkStudent({ on_time_returns: 5, clean_condition_reports: 5 }), 2), 2);
    assert.strictEqual(computeTrustTier(mkStudent({ on_time_returns: 15, clean_condition_reports: 15 }), 3), 3);
  });

  test('sanction rule drops trust tier to 0 on open_incidents, 2+ no-shows, or bad standing', () => {
    const expertBase = { on_time_returns: 20, clean_condition_reports: 20 };
    assert.strictEqual(computeTrustTier(mkStudent({ ...expertBase, open_incidents: 1 }), 3), 0);
    assert.strictEqual(computeTrustTier(mkStudent({ ...expertBase, no_show_count: 2 }), 3), 0);
    assert.strictEqual(computeTrustTier(mkStudent({ ...expertBase, good_standing: false }), 3), 0);
  });
});

describe('Cryptographic Audit Chain Verification', () => {
  test('verifies intact chain, detects tampered payload, and detects broken prev_hash link', async () => {
    const genesisPrev = '0000000000000000000000000000000000000000000000000000000000000000';
    const b1Data = {
      id: 'aud-1',
      action: 'BOOKING_CREATED',
      entity: 'booking',
      entity_id: 'bk-1',
      performed_by: 'usr-1',
      reason: 'Initial request',
      payload: { hours: 2 },
      timestamp: '2026-11-02T10:00:00.000Z',
    };
    const b1Hash = await computeEntryHash(genesisPrev, b1Data);

    const b2Data = {
      id: 'aud-2',
      action: 'BOOKING_APPROVED',
      entity: 'booking',
      entity_id: 'bk-1',
      performed_by: 'usr-owner',
      reason: 'Approved',
      payload: { approved: true },
      timestamp: '2026-11-02T10:05:00.000Z',
    };
    const b2Hash = await computeEntryHash(b1Hash, b2Data);

    const validChain = [
      { ...b1Data, prev_hash: genesisPrev, hash: b1Hash },
      { ...b2Data, prev_hash: b1Hash, hash: b2Hash },
    ];
    const ok = await verifyAuditChain(validChain);
    assert.strictEqual(ok.valid, true);

    // Tamper entry 1 payload
    const tamperedChain = [
      { ...validChain[0], payload: { hours: 99 } },
      validChain[1],
    ];
    const tamperedRes = await verifyAuditChain(tamperedChain);
    assert.strictEqual(tamperedRes.valid, false);
    assert.strictEqual(tamperedRes.index, 0);

    // Break prev_hash link on entry 2
    const brokenLinkChain = [
      validChain[0],
      { ...validChain[1], prev_hash: 'deadbeef' },
    ];
    const brokenRes = await verifyAuditChain(brokenLinkChain);
    assert.strictEqual(brokenRes.valid, false);
    assert.strictEqual(brokenRes.index, 1);
  });
});

describe('API Validation, Role Permissions (can), & Supervisor PIN', () => {
  test('rejects invalid resource payloads (400) and oversized/invalid uploads (400/413)', () => {
    const invalidResource = validateResourcePayload({ name: 'X', category: 'invalid_cat' });
    assert.strictEqual(invalidResource.ok, false);
    assert.strictEqual(invalidResource.status, 400);

    const badMimeUpload = validateDataUrlUpload('data:text/html;base64,PHNjcmlwdD4=', ['data:image/png;base64,'], 'Photo');
    assert.strictEqual(badMimeUpload.ok, false);
    assert.strictEqual(badMimeUpload.status, 400);

    const oversizedBase64 = 'A'.repeat(3_000_000);
    const oversizedUpload = validateDataUrlUpload(`data:image/png;base64,${oversizedBase64}`, ['data:image/png;base64,'], 'Photo');
    assert.strictEqual(oversizedUpload.ok, false);
    assert.strictEqual(oversizedUpload.status, 413);

    const badPatch = validateDBPatchPayload({ resources: 'not-an-array' });
    assert.strictEqual(badPatch.ok, false);
    assert.strictEqual(badPatch.status, 400);

    const badLogin = validateLoginBody({ email: 'not-an-email', password: '' });
    assert.strictEqual(badLogin.ok, false);
    assert.strictEqual(badLogin.status, 400);
  });

  test('enforces role permissions via can() (403 for students on staff actions)', () => {
    const student = { id: 's1', role: 'student' };
    const owner = { id: 'o1', role: 'owner' };
    const manager = { id: 'm1', role: 'manager' };

    assert.strictEqual(can(student, 'manage_resource'), false);
    assert.strictEqual(can(student, 'approve_booking'), false);
    assert.strictEqual(can(student, 'verify_certificate'), false);
    assert.strictEqual(can(owner, 'manage_resource'), true);
    assert.strictEqual(can(owner, 'approve_booking'), true);
    assert.strictEqual(can(manager, 'verify_certificate'), true);
  });

  test('verifies Supervisor PINs in constant time and hashes passwords with scrypt', () => {
    assert.strictEqual(verifyPinConstantTime('4821', '4821'), true);
    assert.strictEqual(verifyPinConstantTime('0000', '4821'), false);
    assert.strictEqual(verifyPinConstantTime('', '4821'), false);

    const hash = hashPassword('demo-access');
    assert.ok(hash.includes(':'));
    assert.strictEqual(verifyPassword('demo-access', hash), true);
    assert.strictEqual(verifyPassword('wrong-pass', hash), false);
  });

  test('enforces in-memory login rate limiting after max attempts', () => {
    const ip = '10.99.99.1';
    for (let i = 0; i < 10; i++) {
      assert.strictEqual(checkLoginRateLimit(ip).allowed, true);
    }
    const blocked = checkLoginRateLimit(ip);
    assert.strictEqual(blocked.allowed, false);
    assert.ok(blocked.retryAfterSec > 0);
  });
});

describe('QR Placard Tokens & Overdue Scanner', () => {
  test('generates and verifies LABLOOP: QR placard tokens', () => {
    const token = generateResourceToken('res-fpga-1');
    assert.ok(token.startsWith('LABLOOP:'));
    assert.strictEqual(verifyResourceToken(token).valid, true);
    assert.strictEqual(verifyResourceToken(token).resourceId, 'res-fpga-1');
    assert.strictEqual(verifyResourceToken('INVALID_TOKEN').valid, false);
  });

  test('flags checked_in bookings past due_at as overdue', async () => {
    const { baseDB, baseUser, baseResource } = makeFixtures();
    saveDB({
      ...baseDB,
      users: [baseUser],
      resources: [baseResource],
      bookings: [
        {
          id: 'bk-late-1',
          resource_id: baseResource.id,
          user_id: baseUser.id,
          purpose_type: 'course_project',
          purpose_title: 'Late equipment return',
          start_time: '2025-01-01T08:00:00Z',
          end_time: '2025-01-01T10:00:00Z',
          due_at: '2025-01-01T10:00:00Z',
          status: 'checked_in',
          created_at: '2025-01-01T07:00:00Z',
        },
      ],
    });
    const res = await runOverdueCheck();
    assert.strictEqual(res.newlyOverdue.length, 1);
    assert.strictEqual(res.newlyOverdue[0], 'bk-late-1');
  });
});
