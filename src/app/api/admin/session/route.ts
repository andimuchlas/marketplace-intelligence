import { NextResponse } from 'next/server';
import { z } from 'zod';
import {
  ADMIN_SESSION_COOKIE,
  adminSessionCookieOptions,
  checkAdminAuth,
  createAdminSessionToken,
  isAdminConfigured,
  verifyAdminKey,
} from '@/lib/security/adminAuth';
import { rateLimiter, createRateLimitResponse } from '@/lib/security/rateLimiter';
import { getClientIp } from '@/lib/security/clientIp';
import { recordAdminAudit } from '@/db';

export const dynamic = 'force-dynamic';

const NO_STORE = { 'Cache-Control': 'no-store' };
const LoginSchema = z.object({ key: z.string().min(1).max(512) });

/** GET /api/admin/session: is the current browser logged in? */
export async function GET(request: Request) {
  return NextResponse.json(
    {
      configured: isAdminConfigured(),
      authenticated: checkAdminAuth(request) === 'ok',
    },
    { headers: NO_STORE }
  );
}

/** POST /api/admin/session {key}: exchange the admin key for an httpOnly session cookie. */
export async function POST(request: Request) {
  const clientIp = getClientIp(request.headers);

  // Brute-force protection: 5 attempts per IP per 15 minutes.
  const rateLimit = await rateLimiter.check(clientIp, 'login');
  if (!rateLimit.allowed) {
    return createRateLimitResponse(rateLimit);
  }

  if (!isAdminConfigured()) {
    return NextResponse.json(
      { success: false, error: 'Admin API belum dikonfigurasi di server' },
      { status: 503, headers: NO_STORE }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    body = undefined;
  }
  const parsed = LoginSchema.safeParse(body);

  if (!parsed.success || !verifyAdminKey(parsed.data.key)) {
    await recordAdminAudit({ action: 'login_failed', clientIp });
    return NextResponse.json(
      { success: false, error: 'Kunci admin tidak valid' },
      { status: 401, headers: NO_STORE }
    );
  }

  const token = createAdminSessionToken();
  if (!token) {
    return NextResponse.json({ success: false }, { status: 503, headers: NO_STORE });
  }

  await recordAdminAudit({ action: 'login', clientIp });

  const response = NextResponse.json({ success: true }, { headers: NO_STORE });
  response.cookies.set(ADMIN_SESSION_COOKIE, token, adminSessionCookieOptions());
  return response;
}

/** DELETE /api/admin/session: log out. */
export async function DELETE() {
  const response = NextResponse.json({ success: true }, { headers: NO_STORE });
  response.cookies.set(ADMIN_SESSION_COOKIE, '', adminSessionCookieOptions(0));
  return response;
}
