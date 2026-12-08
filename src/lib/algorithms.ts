// ============================================================
// Yantrz — Fair-Use Quotas & Waitlist Helpers
// ============================================================

import type { PurposeType } from './types';

// Purpose labels for booking requests
export const PURPOSE_WEIGHTS: Record<PurposeType, number> = {
  course_project: 50,
  research: 45,
  startup_prototype: 35,
  casual_use: 20,
};

// Daily cap per user (hours) before being waitlisted
export const DEFAULT_DAILY_HOUR_CAP = 10;

/**
 * Check whether a user has exceeded their daily usage quota.
 * Returns true if the user should be auto-waitlisted.
 */
export function exceedsDailyQuota(
  dailyBookings: number,
  maxPerDay: number
): boolean {
  return dailyBookings >= maxPerDay;
}

/**
 * Generate an explainable decision payload.
 * Every booking outcome returns a human-readable reason code.
 */
export function explainDecision(
  status: 'approved' | 'waitlisted' | 'rejected' | 'pending_review',
  ctx: {
    position?: number;
    reason?: string;
    max_per_day?: number;
    daily_bookings?: number;
    eligible?: boolean;
  }
): { explanation_code: string; message: string } {
  switch (status) {
    case 'pending_review':
      return {
        explanation_code: 'PENDING_HUMAN_REVIEW',
        message: 'Request submitted for owner/manager review.',
      };
    case 'approved':
      return {
        explanation_code: 'APPROVED_STANDARD',
        message: 'Approved — prerequisites verified and within fair usage limits.',
      };

    case 'waitlisted':
      if (ctx.max_per_day && ctx.daily_bookings !== undefined && ctx.daily_bookings >= ctx.max_per_day) {
        return {
          explanation_code: 'WAITLISTED_DAILY_QUOTA_EXCEEDED',
          message: `Waitlisted: you've used your daily quota of ${ctx.max_per_day} bookings. Position #${ctx.position ?? '?'}.`,
        };
      }
      if (ctx.reason === 'hourly_cap') {
        return {
          explanation_code: 'WAITLISTED_HOURLY_CAP_REACHED',
          message: `Waitlisted: this resource is fully booked for your requested slot. Position #${ctx.position ?? '?'}.`,
        };
      }
      return {
        explanation_code: 'WAITLISTED_CAPACITY_FULL',
        message: `Waitlisted: resource capacity reached. Position #${ctx.position ?? '?'}.`,
      };

    case 'rejected':
      if (ctx.eligible === false) {
        return {
          explanation_code: 'REJECTED_PREREQUISITE_MISSING',
          message: 'Rejected: required training certificate or qualification is missing. Complete the training to book this resource.',
        };
      }
      return {
        explanation_code: 'REJECTED_NO_AVAILABILITY',
        message: 'Rejected: no available slots match your requested time. Try another slot.',
      };
  }
}

/**
 * Compute the FIFO waitlist position for a new entry.
 */
export function computeWaitlistPosition(
  existingEntries: { created_at: string }[]
): number {
  return existingEntries.length + 1;
}

/**
 * Format a human-readable timestamp for the audit timeline.
 */
export function formatAuditTime(timestamp: string): string {
  const date = new Date(timestamp);
  if (Number.isNaN(date.getTime())) return timestamp;
  return date.toLocaleString('en-IN', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true,
  });
}

/**
 * Calculate weekly booked hours from a list of bookings.
 */
export function sumWeeklyHours(bookings: { start_time: string; end_time: string }[]): number {
  const now = new Date();
  const weekStart = new Date(now);
  weekStart.setDate(weekStart.getDate() - 7);
  weekStart.setHours(0, 0, 0, 0);

  let total = 0;
  for (const b of bookings) {
    const start = new Date(b.start_time);
    const end = new Date(b.end_time);
    if (start >= weekStart && !Number.isNaN(start.getTime()) && !Number.isNaN(end.getTime())) {
      total += (end.getTime() - start.getTime()) / (1000 * 60 * 60);
    }
  }
  return Math.round(total * 100) / 100;
}
