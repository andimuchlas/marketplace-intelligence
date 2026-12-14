import { createHash, createHmac, timingSafeEqual } from 'crypto';

export type AdminAuthResult = 'ok' | 'unauthorized' | 'not_configured' | 'csrf_rejected';

const MIN_SECRET_LENGTH = 16;
export const ADMIN_SESSION_COOKIE = 'ri_admin_session';
export const ADMIN_SESSION_TTL_SECONDS = 8 * 60 * 60; // 8 hours
const SESSION_VERSION = 'v1';

function digest(value: string): Buffer {
  // Hash both sides so timingSafeEqual always compares equal-length buffers
  // and the secret's length is not leaked through timing.
  return createHash('sha256').update(value, 'utf8').digest();
}

function safeEqual(a: string, b: string): boolean {
  return timingSafeEqual(digest(a), digest(b));
}

/**
 * Returns the admin secret, or null when it is missing / too short. There is
 * intentionally NO hardcoded fallback: without a real secret the admin API is
 * disabled instead of accepting a value published in the repository.
 */
function getAdminSecret(): string | null {
  const secret = process.env.ADMIN_SECRET_KEY;
  return secret && secret.length >= MIN_SECRET_LENGTH ? secret : null;
}

export function isAdminConfigured(): boolean {
  return getAdminSecret() !== null;
}

/** Constant-time check of a key typed into the login form. */
export function verifyAdminKey(candidate: string): boolean {
  const secret = getAdminSecret();
  return secret !== null && candidate.length > 0 && safeEqual(candidate, secret);
}

// ---------------------------------------------------------------------------
// Session tokens: "v1.<expiresAtSeconds>.<hmac>" stored in an httpOnly cookie.
// The HMAC key is derived from ADMIN_SECRET_KEY, so rotating the secret logs
// every session out. Nothing secret is ever exposed to client-side JavaScript.
// ---------------------------------------------------------------------------

function sign(payload: string, secret: string): string {
  return createHmac('sha256', `admin-session:${secret}`).update(payload).digest('base64url');
}

export function createAdminSessionToken(nowMs = Date.now()): string | null {
  const secret = getAdminSecret();
  if (!secret) return null;
  const expiresAt = Math.floor(nowMs / 1000) + ADMIN_SESSION_TTL_SECONDS;
  const payload = `${SESSION_VERSION}.${expiresAt}`;
  return `${payload}.${sign(payload, secret)}`;
}

export function verifyAdminSessionToken(token: string | undefined | null, nowMs = Date.now()): boolean {
  const secret = getAdminSecret();
  if (!secret || !token) return false;

  const parts = token.split('.');
  if (parts.length !== 3 || parts[0] !== SESSION_VERSION) return false;

  const expiresAt = Number(parts[1]);
  if (!Number.isInteger(expiresAt) || expiresAt * 1000 <= nowMs) return false;

  return safeEqual(parts[2], sign(`${parts[0]}.${parts[1]}`, secret));
}

function readCookie(request: Request, name: string): string | null {
  const header = request.headers.get('cookie');
  if (!header) return null;
  for (const part of header.split(';')) {
    const [key, ...rest] = part.trim().split('=');
    if (key === name) return decodeURIComponent(rest.join('='));
  }
  return null;
}

function extractBearer(request: Request): string | null {
  const authHeader = request.headers.get('authorization');
  if (authHeader?.startsWith('Bearer ')) {
    return authHeader.slice(7).trim() || null;
  }
  return request.headers.get('x-admin-key')?.trim() || null;
}

/**
 * Cookie-authenticated, state-changing requests must come from our own origin.
 * (SameSite=Strict already blocks most cross-site requests; this is defence in depth.)
 */
function isSameOrigin(request: Request): boolean {
  const fetchSite = request.headers.get('sec-fetch-site');
  if (fetchSite) return fetchSite === 'same-origin';

  const origin = request.headers.get('origin');
  if (!origin) return false;
  try {
    return new URL(origin).host === new URL(request.url).host;
  } catch {
    return false;
  }
}

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

/**
 * Authorizes an admin API request via either:
 * - the httpOnly session cookie set by /api/admin/session (browser CMS), or
 * - `Authorization: Bearer <ADMIN_SECRET_KEY>` / `x-admin-key` (scripts, CLI).
 */
export function checkAdminAuth(request: Request): AdminAuthResult {
  if (!getAdminSecret()) return 'not_configured';

  const bearer = extractBearer(request);
  if (bearer) {
    return verifyAdminKey(bearer) ? 'ok' : 'unauthorized';
  }

  if (verifyAdminSessionToken(readCookie(request, ADMIN_SESSION_COOKIE))) {
    if (!SAFE_METHODS.has(request.method) && !isSameOrigin(request)) {
      return 'csrf_rejected';
    }
    return 'ok';
  }

  return 'unauthorized';
}

export function adminSessionCookieOptions(maxAgeSeconds = ADMIN_SESSION_TTL_SECONDS) {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict' as const,
    path: '/',
    maxAge: maxAgeSeconds,
  };
}
