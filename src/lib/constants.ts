// ============================================================
// Yantrz — Centralized Policy & Validation Constants
// ============================================================

import type {
  BookingStatus,
  IncidentSeverity,
  IncidentStatus,
  IncidentType,
  PurposeType,
  ResourceCategory,
  TrustTier,
  UserRole,
} from './types';

export const WEEKLY_BOOKING_CAP_HOURS = 30;
export const DEFAULT_DAILY_BOOKING_CAP = 2;
export const DEFAULT_MAX_BOOKING_HOURS = 4;

export const MAX_UPLOAD_BYTES = 2 * 1024 * 1024; // 2 MB

export const ALLOWED_IMAGE_DATA_URL_PREFIXES = [
  'data:image/png;base64,',
  'data:image/jpeg;base64,',
  'data:image/jpg;base64,',
] as const;

export const ALLOWED_CERT_DATA_URL_PREFIXES = [
  'data:application/pdf;base64,',
  ...ALLOWED_IMAGE_DATA_URL_PREFIXES,
] as const;

export const LOGIN_RATE_LIMIT_MAX = 10;
export const LOGIN_RATE_LIMIT_WINDOW_MS = 60_000;

export const DEMO_ACCOUNT_DEFAULT_PASSWORD = 'demo-access';

export const TRUST_TIER_THRESHOLDS: Record<
  Exclude<TrustTier, 0>,
  { minBadges: number; minReturns: number; minCleanReports: number }
> = {
  1: { minBadges: 1, minReturns: 1, minCleanReports: 1 },
  2: { minBadges: 2, minReturns: 5, minCleanReports: 5 },
  3: { minBadges: 3, minReturns: 15, minCleanReports: 15 },
};

export const VALID_USER_ROLES: readonly UserRole[] = [
  'student',
  'faculty',
  'researcher',
  'owner',
  'manager',
  'admin',
];

export const STAFF_ROLES: readonly UserRole[] = ['owner', 'manager', 'admin'];

export const VALID_RESOURCE_CATEGORIES: readonly ResourceCategory[] = [
  'equipment',
  'lab_space',
  'device',
  'instrument',
];

export const VALID_RESOURCE_STATUSES: readonly ('available' | 'maintenance' | 'retired')[] = [
  'available',
  'maintenance',
  'retired',
];

export const VALID_BOOKING_STATUSES: readonly BookingStatus[] = [
  'pending',
  'approved',
  'rejected',
  'waitlisted',
  'checked_in',
  'returned',
  'cancelled',
  'overdue',
  'no_show',
];

export const VALID_PURPOSE_TYPES: readonly PurposeType[] = [
  'course_project',
  'research',
  'startup_prototype',
  'casual_use',
];

export const VALID_INCIDENT_TYPES: readonly IncidentType[] = [
  'damage',
  'delay',
  'safety',
  'no_show',
  'misuse',
  'scheduling_conflict',
];

export const VALID_INCIDENT_SEVERITIES: readonly IncidentSeverity[] = [
  'low',
  'medium',
  'high',
  'critical',
];

export const VALID_INCIDENT_STATUSES: readonly IncidentStatus[] = [
  'open',
  'under_review',
  'resolved',
];
