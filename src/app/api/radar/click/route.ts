import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { rateLimiter, createRateLimitResponse } from '@/lib/security/rateLimiter';
import { getClientIp } from '@/lib/security/clientIp';
import { parseAllowedRedirect } from '@/lib/security/redirectAllowlist';
import { recordAffiliateClick } from '@/db';

const ClickQuerySchema = z.object({
  marketplace: z.string().min(1).max(50),
  productId: z.string().min(1).max(200),
  q: z.string().max(200).optional(),
  targetUrl: z.string().max(2048),
});

const PostBeaconSchema = z.object({
  marketplace: z.string().min(1).max(50),
  productId: z.string().min(1).max(200),
  query: z.string().max(200).optional(),
});

const BOT_UA_PATTERN =
  /bot|crawler|spider|slurp|facebookexternalhit|headlesschrome|python|curl|wget|scanner|semrush|ahrefs|seobility|seoptimer|screaming/i;

function isBotRequest(request: NextRequest): boolean {
  return BOT_UA_PATTERN.test(request.headers.get('user-agent') || '');
}

export async function GET(request: NextRequest) {
  const rateLimit = await rateLimiter.check(getClientIp(request.headers), 'click');
  if (!rateLimit.allowed) {
    return createRateLimitResponse(rateLimit);
  }

  const searchParams = request.nextUrl.searchParams;
  const validation = ClickQuerySchema.safeParse({
    marketplace: searchParams.get('marketplace'),
    productId: searchParams.get('productId'),
    q: searchParams.get('q') || undefined,
    targetUrl: searchParams.get('targetUrl'),
  });

  if (!validation.success) {
    return NextResponse.json({ success: false, error: 'INVALID_CLICK_PARAMETERS' }, { status: 400 });
  }

  const { marketplace, productId, q, targetUrl } = validation.data;

  // Only redirect to known marketplace domains; anything else would make this
  // endpoint an open redirect usable for phishing under our domain.
  const destination = parseAllowedRedirect(targetUrl);
  if (!destination) {
    return NextResponse.json({ success: false, error: 'TARGET_NOT_ALLOWED' }, { status: 400 });
  }

  // Awaited on purpose: on serverless, un-awaited promises can be frozen once the
  // response is sent, silently dropping the click. The insert is a single fast query
  // and recordAffiliateClick never throws.
  if (!isBotRequest(request)) {
    await recordAffiliateClick(marketplace, productId, q);
  }

  const response = NextResponse.redirect(destination, 302);
  response.headers.set('X-Robots-Tag', 'noindex, nofollow');
  response.headers.set('Cache-Control', 'no-store');
  response.headers.set('Referrer-Policy', 'no-referrer-when-downgrade');
  return response;
}

export async function POST(request: NextRequest) {
  const rateLimit = await rateLimiter.check(getClientIp(request.headers), 'click');
  if (!rateLimit.allowed) {
    return createRateLimitResponse(rateLimit);
  }

  let json: unknown;
  try {
    json = await request.json();
  } catch {
    return NextResponse.json({ success: false }, { status: 400 });
  }

  const validation = PostBeaconSchema.safeParse(json);
  if (!validation.success) {
    return NextResponse.json({ success: false }, { status: 400 });
  }

  if (!isBotRequest(request)) {
    const { marketplace, productId, query } = validation.data;
    await recordAffiliateClick(marketplace, productId, query);
  }

  return NextResponse.json({ success: true });
}
