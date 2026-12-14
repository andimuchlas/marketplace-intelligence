import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { radarAggregator } from '@/domain/radar/radarAggregator';
import { rateLimiter, createRateLimitResponse, applyRateLimitHeaders } from '@/lib/security/rateLimiter';
import { getClientIp } from '@/lib/security/clientIp';
import { recordSearchQuery, recordPriceSnapshots } from '@/db';
import { logger } from '@/lib/observability/logger';

const SearchQuerySchema = z.object({
  q: z
    .string({ error: 'Query pencarian diperlukan' })
    .trim()
    .min(2, 'Kata kunci minimal 2 karakter')
    .max(100, 'Kata kunci maksimal 100 karakter'),
});

export async function GET(request: NextRequest) {
  // 1. Resolve client IP for Rate Limiting (spoof-resistant, see getClientIp)
  const clientIp = getClientIp(request.headers);

  // 2. Enforce Rate Limit (Max 20 requests per minute per IP)
  const rateLimit = await rateLimiter.check(clientIp, 'search');
  if (!rateLimit.allowed) {
    return createRateLimitResponse(rateLimit);
  }

  // 3. Validate query parameter
  // Note: there is deliberately no public `skipCache` switch: letting anonymous
  // callers bypass the cache would let them hammer the upstream marketplace APIs.
  const validation = SearchQuerySchema.safeParse({
    q: request.nextUrl.searchParams.get('q') || '',
  });

  if (!validation.success) {
    return NextResponse.json(
      {
        success: false,
        error: 'INVALID_QUERY',
        message: validation.error.issues[0]?.message || 'Query tidak valid',
      },
      { status: 400 }
    );
  }

  const { q } = validation.data;

  try {
    // 4. Execute Radar aggregation (Checks Redis -> Adapters -> Normalizer)
    const result = await radarAggregator.search(q);

    // 5. Log to Neon. Awaited (in parallel) because un-awaited promises may be frozen
    //    on serverless once the response is sent; both helpers swallow their own errors.
    //    Snapshots are only stored for fresh (non-cached) results to avoid duplicates.
    await Promise.all([
      recordSearchQuery(q),
      !result.cached && result.offers.length > 0
        ? recordPriceSnapshots(q, result.offers)
        : Promise.resolve(),
    ]);

    // 6. Build response with rate limit and cache headers
    const response = NextResponse.json(
      {
        success: true,
        data: result,
      },
      { status: 200 }
    );

    applyRateLimitHeaders(response.headers, rateLimit);
    // Cache control: CDN and browser can cache for 1 hour, stale-while-revalidate for 10 min
    response.headers.set('Cache-Control', 'public, s-maxage=3600, stale-while-revalidate=600');

    return response;
  } catch (error) {
    logger.error('radar.search_failed', error, { query: q });
    return NextResponse.json(
      {
        success: false,
        error: 'SERVER_ERROR',
        message: 'Gagal memproses perbandingan harga. Silakan coba lagi.',
      },
      { status: 500 }
    );
  }
}
