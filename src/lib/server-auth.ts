// ============================================================
// Yantrz — Server-Side Auth, Password Hashing & Sanitization
// ============================================================

import crypto from 'node:crypto';
import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import {
  LOGIN_RATE_LIMIT_MAX,
  LOGIN_RATE_LIMIT_WINDOW_MS,
  STAFF_ROLES,
} from './constants';
import type { LabloopDB } from './db';
import { getServerDB } from './server-store';
import type { Resource, User, UserRole } from './types';

export const SESSION_COOKIE_NAME = 'yantrz_session';
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 days

if (process.env.NODE_ENV === 'production' && !process.env.SESSION_SECRET) {
  console.warn('CRITICAL: SESSION_SECRET is not set. Sessions will reset on every server restart.');
}

const PROCESS_SECRET =
  process.env.SESSION_SECRET ||
  crypto.randomBytes(32).toString('hex');

interface SessionPayload {
  uid: string;
  role: UserRole;
  exp: number;
}

/**
 * Hash a plaintext password with a random 16-byte salt using Node's scrypt.
 */
export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `scrypt:${salt}:${derived}`;
}

/**
 * Constant-time password verification against a stored scrypt hash.
 */
export function verifyPassword(password: string, storedHash: string): boolean {
  if (!storedHash || !storedHash.startsWith('scrypt:')) return false;
  const parts = storedHash.split(':');
  if (parts.length !== 3) return false;
  const [, salt, expectedHex] = parts;
  if (!salt || !expectedHex) return false;

  try {
    const derived = crypto.scryptSync(password, salt, 64);
    const expected = Buffer.from(expectedHex, 'hex');
    if (derived.length !== expected.length) return false;
    return crypto.timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}

/**
 * Constant-time comparison for short numeric Supervisor PINs.
 */
export function verifyPinConstantTime(provided: string, expected: string): boolean {
  const a = Buffer.from(provided.trim(), 'utf8');
  const b = Buffer.from(expected.trim(), 'utf8');
  if (a.length !== b.length || a.length === 0) return false;
  return crypto.timingSafeEqual(a, b);
}

/**
 * Create an HMAC-signed session token for the httpOnly cookie.
 */
export function createSessionToken(user: { id: string; role: UserRole }): string {
  const payload: SessionPayload = {
    uid: user.id,
    role: user.role,
    exp: Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS,
  };
  const encoded = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = crypto
    .createHmac('sha256', PROCESS_SECRET)
    .update(encoded)
    .digest('base64url');
  return `${encoded}.${sig}`;
}

/**
 * Verify an HMAC-signed session token and check expiration.
 */
export function verifySessionToken(token: string): SessionPayload | null {
  if (!token || !token.includes('.')) return null;
  const [encoded, sig] = token.split('.');
  if (!encoded || !sig) return null;

  try {
    const expectedSig = crypto
      .createHmac('sha256', PROCESS_SECRET)
      .update(encoded)
      .digest('base64url');
    const a = Buffer.from(sig, 'utf8');
    const b = Buffer.from(expectedSig, 'utf8');
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
      return null;
    }
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as SessionPayload;
    if (!parsed.uid || !parsed.exp || parsed.exp < Math.floor(Date.now() / 1000)) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

/**
 * Read the authoritative signed-in user from the httpOnly session cookie.
 */
export async function getSessionUser(): Promise<User | null> {
  try {
    const cookieStore = await cookies();
    const raw = cookieStore.get(SESSION_COOKIE_NAME)?.value;
    if (!raw) return null;
    const payload = verifySessionToken(raw);
    if (!payload) return null;
    const db = await getServerDB();
    return db.users.find((u) => u.id === payload.uid) || null;
  } catch {
    return null;
  }
}

/**
 * Attach the signed httpOnly session cookie to a NextResponse.
 */
export function setSessionCookie(res: NextResponse, user: Pick<User, 'id' | 'role'>): void {
  const token = createSessionToken(user);
  res.cookies.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: SESSION_TTL_SECONDS,
  });
}

/**
 * Clear the session cookie on logout.
 */
export function clearSessionCookie(res: NextResponse): void {
  res.cookies.set(SESSION_COOKIE_NAME, '', {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 0,
  });
}

/**
 * Strip password_hash before returning any user object in an API response.
 */
export function sanitizeUserForResponse(user: User & { password_hash?: string }): User {
  const { password_hash: _removed, ...safeUser } = user;
  return safeUser as User;
}

/**
 * Strip supervisor_pin from resources for non-staff viewers.
 */
export function sanitizeResourceForResponse(
  resource: Resource,
  viewerRole?: UserRole | null
): Resource {
  if (viewerRole && STAFF_ROLES.includes(viewerRole)) {
    return resource;
  }
  const { supervisor_pin: _pin, ...safeResource } = resource;
  return safeResource as Resource;
}

/**
 * Sanitize the entire DB snapshot for API responses based on viewer role.
 */
export function sanitizeDBForResponse(db: LabloopDB, viewer: User | null): LabloopDB {
  return {
    ...db,
    users: db.users.map((u) => sanitizeUserForResponse(u as User & { password_hash?: string })),
    resources: db.resources.map((r) => sanitizeResourceForResponse(r, viewer?.role || null)),
  };
}

// ============================================================
// Simple In-Memory Login Rate Limiter
// ============================================================

const loginAttempts = new Map<string, { count: number; resetAt: number }>();

export function checkLoginRateLimit(key: string): { allowed: boolean; retryAfterSec?: number } {
  const now = Date.now();
  const entry = loginAttempts.get(key);

  if (!entry || now > entry.resetAt) {
    loginAttempts.set(key, { count: 1, resetAt: now + LOGIN_RATE_LIMIT_WINDOW_MS });
    return { allowed: true };
  }

  if (entry.count >= LOGIN_RATE_LIMIT_MAX) {
    return {
      allowed: false,
      retryAfterSec: Math.max(1, Math.ceil((entry.resetAt - now) / 1000)),
    };
  }

  entry.count += 1;
  return { allowed: true };
}
