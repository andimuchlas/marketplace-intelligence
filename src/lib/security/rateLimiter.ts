import { NextResponse } from 'next/server';
import { getOptionalRedis } from '@/lib/redis';

export type RateLimitAction = 'search' | 'click' | 'page' | 'login';

/** Per-minute defaults, overridable via env. `page` = server-rendered /search views. */
const DEFAULT_LIMITS: Record<RateLimitAction, () => number> = {
  search: () => Number(process.env.RADAR_SEARCH_RATE_LIMIT_PER_MINUTE) || 20,
  click: () => Number(process.env.RADAR_CLICK_RATE_LIMIT_PER_MINUTE) || 60,
  page: () => Number(process.env.RADAR_PAGE_RATE_LIMIT_PER_MINUTE) || 30,
  login: () => 5,
};

/** Window length per action; login attempts use a longer window to slow brute force. */
const DEFAULT_WINDOWS: Record<RateLimitAction, number> = {
  search: 60,
  click: 60,
  page: 60,
  login: 15 * 60,
};

interface RateLimitConfig {
  limit: number;
  windowSeconds: number;
}

interface RateLimitResult {
  allowed: boolean;
  limit: number;
  remaining: number;
  resetSeconds: number;
}

interface MemoryBucket {
  count: number;
  resetAt: number;
}

/** Upper bound for in-memory buckets before expired entries are swept. */
const MEMORY_SWEEP_THRESHOLD = 5_000;

class RateLimiterService {
  private redis = getOptionalRedis();
  private memoryBuckets = new Map<string, MemoryBucket>();

  /** Drops expired buckets so the fallback map cannot grow without bound. */
  private sweepExpired(now: number) {
    if (this.memoryBuckets.size < MEMORY_SWEEP_THRESHOLD) return;
    this.memoryBuckets.forEach((bucket, key) => {
      if (now >= bucket.resetAt) this.memoryBuckets.delete(key);
    });
  }

  async check(
    identifier: string,
    action: RateLimitAction = 'search',
    customConfig?: Partial<RateLimitConfig>
  ): Promise<RateLimitResult> {
    const limit = customConfig?.limit ?? DEFAULT_LIMITS[action]();

    const windowSeconds = customConfig?.windowSeconds ?? DEFAULT_WINDOWS[action];
    const key = `ratelimit:${action}:${identifier}`;

    // 1. Redis: INCR + EXPIRE NX in one MULTI so a crash between the two calls can
    //    never leave a counter without a TTL (which would block an IP forever).
    const { client } = this.redis;
    if (client && this.redis.isAvailable()) {
      try {
        const results = await client
          .multi()
          .incr(key)
          .expire(key, windowSeconds, 'NX')
          .ttl(key)
          .exec();
        if (!results || results.some(([err]) => err)) throw new Error('Redis MULTI failed');

        const count = Number(results[0][1]);
        const ttl = Number(results[2][1]);
        return {
          allowed: count <= limit,
          limit,
          remaining: Math.max(0, limit - count),
          resetSeconds: ttl > 0 ? ttl : windowSeconds,
        };
      } catch {
        this.redis.markUnavailable();
      }
    }

    // 2. In-Memory Fallback
    const now = Date.now();
    this.sweepExpired(now);
    const bucket = this.memoryBuckets.get(key);

    if (!bucket || now >= bucket.resetAt) {
      this.memoryBuckets.set(key, {
        count: 1,
        resetAt: now + windowSeconds * 1000,
      });
      return {
        allowed: true,
        limit,
        remaining: limit - 1,
        resetSeconds: windowSeconds,
      };
    }

    bucket.count += 1;
    const remaining = Math.max(0, limit - bucket.count);
    const resetSeconds = Math.max(1, Math.ceil((bucket.resetAt - now) / 1000));

    return {
      allowed: bucket.count <= limit,
      limit,
      remaining,
      resetSeconds,
    };
  }

  // Clear memory state (useful for tests)
  clearMemory(): void {
    this.memoryBuckets.clear();
  }
}

export const rateLimiter = new RateLimiterService();

/**
 * Creates a standard HTTP 429 Too Many Requests response with RFC 6585 headers
 */
export function createRateLimitResponse(rateLimit: RateLimitResult): NextResponse {
  return NextResponse.json(
    {
      success: false,
      error: 'TOO_MANY_REQUESTS',
      message:
        'Terlalu banyak permintaan dalam waktu singkat. Silakan tunggu beberapa detik sebelum mencoba kembali.',
      retryAfter: rateLimit.resetSeconds,
    },
    {
      status: 429,
      headers: {
        'X-RateLimit-Limit': rateLimit.limit.toString(),
        'X-RateLimit-Remaining': '0',
        'X-RateLimit-Reset': rateLimit.resetSeconds.toString(),
        'Retry-After': rateLimit.resetSeconds.toString(),
      },
    }
  );
}

/**
 * Applies rate limit headers to a successful response
 */
export function applyRateLimitHeaders(headers: Headers, rateLimit: RateLimitResult): void {
  headers.set('X-RateLimit-Limit', rateLimit.limit.toString());
  headers.set('X-RateLimit-Remaining', rateLimit.remaining.toString());
  headers.set('X-RateLimit-Reset', rateLimit.resetSeconds.toString());
}
