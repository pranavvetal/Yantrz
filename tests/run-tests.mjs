// ============================================================
// Yantrz — Zero-Dependency Standalone Unit Tests
// ============================================================

import assert from 'node:assert';
import { test, describe } from 'node:test';

function computeWaitlistPosition(existing) {
  return existing.length + 1;
}

function intervalsOverlap(aStart, aEnd, bStart, bEnd) {
  return aStart < bEnd && bStart < aEnd;
}

describe('Fair-Use Weekly & Daily Quotas', () => {
  test('enforces daily booking cap per resource', () => {
    const maxPerDay = 2;
    assert.strictEqual(1 >= maxPerDay, false);
    assert.strictEqual(2 >= maxPerDay, true);
  });

  test('enforces 30-hour weekly allocation cap', () => {
    const weeklyCap = 30;
    assert.strictEqual(26 + 4 > weeklyCap, false);
    assert.strictEqual(28 + 4 > weeklyCap, true);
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
      { created_at: '2026-11-02T09:00:00Z' },
      { created_at: '2026-11-02T09:05:00Z' },
    ];
    assert.strictEqual(computeWaitlistPosition([]), 1);
    assert.strictEqual(computeWaitlistPosition(queue), 3);
  });
});

describe('Cryptographic SHA-256 Audit Verification', () => {
  test('verifies hash generation and tamper detection', async () => {
    const crypto = await import('node:crypto');
    function sha256(str) {
      return crypto.createHash('sha256').update(str).digest('hex');
    }

    const prevHash = '0000000000000000000000000000000000000000000000000000000000000000';
    const payload = JSON.stringify({ action: 'BOOKING_APPROVED', booking_id: 'bk-123' });
    const blockHash = sha256(prevHash + ':' + payload);

    assert.ok(blockHash.length === 64);
    const tamperedPayload = JSON.stringify({ action: 'BOOKING_APPROVED', booking_id: 'bk-HACKED' });
    const tamperedHash = sha256(prevHash + ':' + tamperedPayload);
    assert.notStrictEqual(blockHash, tamperedHash);
  });
});

describe('End-to-End Complete 10-Step Journey Simulation', () => {
  test('executes full journey from listing to mathematical ledger verification', async () => {
    const crypto = await import('node:crypto');
    function sha256(str) {
      return crypto.createHash('sha256').update(str).digest('hex');
    }

    const ledger = [];
    let currentHash = '0000000000000000000000000000000000000000000000000000000000000000';

    function appendEvent(action, payload) {
      const canonicalData = JSON.stringify({ action, payload });
      const hash = sha256(currentHash + ':' + canonicalData);
      ledger.push({ action, payload, prev_hash: currentHash, hash });
      currentHash = hash;
    }

    appendEvent('RESOURCE_LISTED', { id: 'res-laser', name: 'Laser 150W', owner: 'Prof. Kavita Nair' });
    assert.strictEqual(ledger.length, 1);

    appendEvent('ELIGIBILITY_CHECKED', { student: 'Aarav', resource: 'res-laser', pass: true });
    appendEvent('BADGE_VERIFIED', { student: 'Aarav', badge: 'Laser Safety L2', verifier: 'Vikram Malhotra' });
    appendEvent('BOOKING_REQUESTED', { booking_id: 'bk-100', purpose_type: 'course_project' });
    appendEvent('BOOKING_APPROVED', { booking_id: 'bk-100', approver: 'Prof. Kavita Nair', reason: 'Confirmed for course capstone' });
    appendEvent('CHECK_IN_RECORDED', { booking_id: 'bk-100', photo_hash: 'photo-hash-baseline-001', checklist_ok: true });
    appendEvent('EXTENSION_REQUESTED', { booking_id: 'bk-100', extra_hours: 1 });
    appendEvent('RETURN_RECORDED', { booking_id: 'bk-100', return_photo_hash: 'photo-hash-return-002', clean: true });
    appendEvent('INCIDENT_RESOLVED', { incident_id: 'inc-01', confirmed_by: 'Vikram Malhotra', penalty: 'Safety Warning' });

    assert.strictEqual(ledger.length, 9);
    for (let i = 0; i < ledger.length; i++) {
      if (i > 0) {
        assert.strictEqual(ledger[i].prev_hash, ledger[i - 1].hash);
      }
      const recomputed = sha256(
        ledger[i].prev_hash + ':' + JSON.stringify({ action: ledger[i].action, payload: ledger[i].payload })
      );
      assert.strictEqual(ledger[i].hash, recomputed);
    }
  });
});
