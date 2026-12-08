// ============================================================
// Yantrz — Server-Side Input & Upload Validation
// ============================================================

import {
  ALLOWED_CERT_DATA_URL_PREFIXES,
  ALLOWED_IMAGE_DATA_URL_PREFIXES,
  MAX_UPLOAD_BYTES,
  VALID_BOOKING_STATUSES,
  VALID_INCIDENT_SEVERITIES,
  VALID_INCIDENT_STATUSES,
  VALID_INCIDENT_TYPES,
  VALID_PURPOSE_TYPES,
  VALID_RESOURCE_CATEGORIES,
  VALID_RESOURCE_STATUSES,
  VALID_USER_ROLES,
} from './constants';
import type { Resource, UserRole } from './types';

export type ValidationResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: string; status: 400 | 413 };

/**
 * Strip control characters and null bytes from user-supplied text.
 */
export function sanitizeText(value: unknown, maxLen = 2000): string {
  if (typeof value !== 'string') return '';
  return value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').trim().slice(0, maxLen);
}

/**
 * Validate a base64 data-URL upload (PDF/PNG/JPG, max 2 MB).
 */
export function validateDataUrlUpload(
  dataUrl: unknown,
  options: { allowPdf: boolean } = { allowPdf: false }
): ValidationResult<string> {
  if (typeof dataUrl !== 'string' || dataUrl.length === 0) {
    return { ok: false, error: 'Missing file payload.', status: 400 };
  }

  const prefixes = options.allowPdf
    ? ALLOWED_CERT_DATA_URL_PREFIXES
    : ALLOWED_IMAGE_DATA_URL_PREFIXES;

  const matchedPrefix = prefixes.find((p) => dataUrl.startsWith(p));
  if (!matchedPrefix) {
    return {
      ok: false,
      error: options.allowPdf
        ? 'Invalid file type. Only PDF, PNG, and JPG files are allowed.'
        : 'Invalid image type. Only PNG and JPG images are allowed.',
      status: 400,
    };
  }

  const base64Part = dataUrl.slice(matchedPrefix.length);
  if (!/^[A-Za-z0-9+/=]+$/.test(base64Part)) {
    return { ok: false, error: 'Malformed base64 file encoding.', status: 400 };
  }

  const estimatedBytes = Math.floor((base64Part.length * 3) / 4);
  if (estimatedBytes > MAX_UPLOAD_BYTES) {
    return {
      ok: false,
      error: 'Uploaded file exceeds the 2 MB maximum size limit.',
      status: 413,
    };
  }

  return { ok: true, data: dataUrl };
}

export function validateEmail(email: unknown): ValidationResult<string> {
  if (typeof email !== 'string') {
    return { ok: false, error: 'Email is required.', status: 400 };
  }
  const normalized = email.trim().toLowerCase();
  if (normalized.length < 5 || normalized.length > 120 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized)) {
    return { ok: false, error: 'Please provide a valid email address.', status: 400 };
  }
  return { ok: true, data: normalized };
}

export function validateLoginBody(body: unknown): ValidationResult<{ email: string; password: string }> {
  if (!body || typeof body !== 'object') {
    return { ok: false, error: 'Invalid request body.', status: 400 };
  }
  const raw = body as Record<string, unknown>;
  const emailRes = validateEmail(raw.email);
  if (!emailRes.ok) return emailRes;

  if (typeof raw.password !== 'string' || raw.password.length === 0 || raw.password.length > 128) {
    return { ok: false, error: 'Password is required.', status: 400 };
  }

  return { ok: true, data: { email: emailRes.data, password: raw.password } };
}

export function validateRegisterBody(body: unknown): ValidationResult<{
  full_name: string;
  email: string;
  role: UserRole;
  password: string;
}> {
  if (!body || typeof body !== 'object') {
    return { ok: false, error: 'Invalid request body.', status: 400 };
  }
  const raw = body as Record<string, unknown>;
  const fullName = sanitizeText(raw.full_name, 100);
  if (fullName.length < 2) {
    return { ok: false, error: 'Full name must be at least 2 characters.', status: 400 };
  }

  const emailRes = validateEmail(raw.email);
  if (!emailRes.ok) return emailRes;

  if (typeof raw.role !== 'string' || !VALID_USER_ROLES.includes(raw.role as UserRole)) {
    return { ok: false, error: 'Invalid user role.', status: 400 };
  }

  if (typeof raw.password !== 'string' || raw.password.length < 4 || raw.password.length > 128) {
    return { ok: false, error: 'Password must be between 4 and 128 characters.', status: 400 };
  }

  return {
    ok: true,
    data: {
      full_name: fullName,
      email: emailRes.data,
      role: raw.role as UserRole,
      password: raw.password,
    },
  };
}

export function validateResourcePayload(
  input: unknown,
  isPartial = false
): ValidationResult<Partial<Resource>> {
  if (!input || typeof input !== 'object') {
    return { ok: false, error: 'Resource payload must be an object.', status: 400 };
  }
  const r = input as Record<string, unknown>;

  if (!isPartial) {
    if (typeof r.id !== 'string' || r.id.trim().length < 3 || r.id.length > 80) {
      return { ok: false, error: 'Valid resource id is required.', status: 400 };
    }
    if (typeof r.name !== 'string' || r.name.trim().length < 2 || r.name.length > 160) {
      return { ok: false, error: 'Resource name must be 2–160 characters.', status: 400 };
    }
    if (typeof r.description !== 'string' || r.description.trim().length < 5 || r.description.length > 2000) {
      return { ok: false, error: 'Resource description must be 5–2000 characters.', status: 400 };
    }
    if (typeof r.location !== 'string' || r.location.trim().length < 2 || r.location.length > 200) {
      return { ok: false, error: 'Resource location must be 2–200 characters.', status: 400 };
    }
    if (!VALID_RESOURCE_CATEGORIES.includes(r.category as any)) {
      return { ok: false, error: 'Invalid resource category.', status: 400 };
    }
  }

  if (r.category !== undefined && !VALID_RESOURCE_CATEGORIES.includes(r.category as any)) {
    return { ok: false, error: 'Invalid resource category.', status: 400 };
  }
  if (r.status !== undefined && !VALID_RESOURCE_STATUSES.includes(r.status as any)) {
    return { ok: false, error: 'Invalid resource status.', status: 400 };
  }
  if (r.hourly_rate !== undefined && (typeof r.hourly_rate !== 'number' || r.hourly_rate < 0 || r.hourly_rate > 100000)) {
    return { ok: false, error: 'hourly_rate must be between 0 and 100000.', status: 400 };
  }
  if (r.deposit_amount !== undefined && (typeof r.deposit_amount !== 'number' || r.deposit_amount < 0 || r.deposit_amount > 500000)) {
    return { ok: false, error: 'deposit_amount must be between 0 and 500000.', status: 400 };
  }
  if (r.max_per_day !== undefined && (typeof r.max_per_day !== 'number' || r.max_per_day < 1 || r.max_per_day > 20)) {
    return { ok: false, error: 'max_per_day must be between 1 and 20.', status: 400 };
  }
  if (r.max_booking_hours !== undefined && (typeof r.max_booking_hours !== 'number' || r.max_booking_hours < 1 || r.max_booking_hours > 24)) {
    return { ok: false, error: 'max_booking_hours must be between 1 and 24.', status: 400 };
  }
  if (r.min_trust_tier !== undefined && ![0, 1, 2, 3].includes(r.min_trust_tier as number)) {
    return { ok: false, error: 'min_trust_tier must be 0, 1, 2, or 3.', status: 400 };
  }
  if (r.supervisor_pin !== undefined && r.supervisor_pin !== '') {
    if (typeof r.supervisor_pin !== 'string' || !/^\d{4,6}$/.test(r.supervisor_pin)) {
      return { ok: false, error: 'supervisor_pin must be 4 to 6 digits.', status: 400 };
    }
  }

  return { ok: true, data: input as Partial<Resource> };
}

/**
 * Validate a partial DB patch sent to POST /api/db, including upload checks.
 */
export function validateDBPatchPayload(patch: unknown): ValidationResult<Record<string, unknown>> {
  if (!patch || typeof patch !== 'object' || Array.isArray(patch)) {
    return { ok: false, error: 'Missing "db" patch object in request body.', status: 400 };
  }

  const p = patch as Record<string, unknown>;
  const allowedKeys = new Set([
    'users',
    'resources',
    'bookings',
    'waitlist',
    'condition_reports',
    'incidents',
    'notifications',
    'audit_logs',
    'certificates',
    'user_badges',
    'badges',
    'groups',
  ]);

  for (const key of Object.keys(p)) {
    if (!allowedKeys.has(key)) {
      return { ok: false, error: `Unsupported field "${key}" in patch.`, status: 400 };
    }
    if (p[key] !== undefined && !Array.isArray(p[key])) {
      return { ok: false, error: `Field "${key}" must be an array.`, status: 400 };
    }
  }

  if (Array.isArray(p.resources)) {
    for (const res of p.resources) {
      const check = validateResourcePayload(res, false);
      if (!check.ok) return check;
    }
  }

  if (Array.isArray(p.bookings)) {
    for (const bk of p.bookings) {
      if (!bk || typeof bk !== 'object') {
        return { ok: false, error: 'Invalid booking entry.', status: 400 };
      }
      const b = bk as Record<string, unknown>;
      if (typeof b.id !== 'string' || typeof b.resource_id !== 'string' || typeof b.user_id !== 'string') {
        return { ok: false, error: 'Booking missing required identifiers.', status: 400 };
      }
      if (!VALID_BOOKING_STATUSES.includes(b.status as any)) {
        return { ok: false, error: 'Invalid booking status.', status: 400 };
      }
      if (!VALID_PURPOSE_TYPES.includes(b.purpose_type as any)) {
        return { ok: false, error: 'Invalid booking purpose_type.', status: 400 };
      }
    }
  }

  if (Array.isArray(p.incidents)) {
    for (const inc of p.incidents) {
      if (!inc || typeof inc !== 'object') {
        return { ok: false, error: 'Invalid incident entry.', status: 400 };
      }
      const i = inc as Record<string, unknown>;
      if (!VALID_INCIDENT_TYPES.includes(i.type as any)) {
        return { ok: false, error: 'Invalid incident type.', status: 400 };
      }
      if (!VALID_INCIDENT_SEVERITIES.includes(i.severity as any)) {
        return { ok: false, error: 'Invalid incident severity.', status: 400 };
      }
      if (!VALID_INCIDENT_STATUSES.includes(i.status as any)) {
        return { ok: false, error: 'Invalid incident status.', status: 400 };
      }
      if (Array.isArray(i.photos)) {
        for (const photo of i.photos) {
          if (typeof photo === 'string' && photo.startsWith('data:')) {
            const imgCheck = validateDataUrlUpload(photo, { allowPdf: false });
            if (!imgCheck.ok) return imgCheck;
          }
        }
      }
    }
  }

  if (Array.isArray(p.condition_reports)) {
    for (const cr of p.condition_reports) {
      if (!cr || typeof cr !== 'object') {
        return { ok: false, error: 'Invalid condition report.', status: 400 };
      }
      const c = cr as Record<string, unknown>;
      if (Array.isArray(c.photos)) {
        for (const photo of c.photos) {
          if (typeof photo === 'string' && photo.startsWith('data:')) {
            const imgCheck = validateDataUrlUpload(photo, { allowPdf: false });
            if (!imgCheck.ok) return imgCheck;
          }
        }
      }
    }
  }

  if (Array.isArray(p.certificates)) {
    for (const cert of p.certificates) {
      if (!cert || typeof cert !== 'object') {
        return { ok: false, error: 'Invalid certificate entry.', status: 400 };
      }
      const c = cert as Record<string, unknown>;
      if (typeof c.name !== 'string' || c.name.trim().length === 0 || c.name.length > 200) {
        return { ok: false, error: 'Certificate name must be 1–200 characters.', status: 400 };
      }
      if (typeof c.file_url === 'string' && c.file_url.startsWith('data:')) {
        const certCheck = validateDataUrlUpload(c.file_url, { allowPdf: true });
        if (!certCheck.ok) return certCheck;
      }
    }
  }

  return { ok: true, data: p };
}
