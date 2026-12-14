import Redis from 'ioredis';

export interface OptionalRedis {
  client: Redis | null;
  /** True only while the connection is up; callers fall back to memory otherwise. */
  isAvailable: () => boolean;
  markUnavailable: () => void;
}

/**
 * Resolves the Redis URL. In production we never guess `localhost`: on a
 * serverless host there is no local Redis and every request would pay a failed
 * connect. Local development keeps the docker-compose default for convenience.
 */
function resolveRedisUrl(): string | null {
  if (process.env.REDIS_URL) return process.env.REDIS_URL;
  if (process.env.NODE_ENV === 'development') return 'redis://localhost:6379';
  return null;
}

let shared: OptionalRedis | null = null;

/**
 * One lazily-connected Redis client shared by the cache and the rate limiter
 * (previously each opened its own connection). Returns a handle whose client is
 * null when Redis is not configured.
 */
export function getOptionalRedis(): OptionalRedis {
  if (shared) return shared;

  const url = resolveRedisUrl();
  let available = false;
  let client: Redis | null = null;

  if (url) {
    try {
      client = new Redis(url, {
        connectTimeout: 2000,
        maxRetriesPerRequest: 1,
        retryStrategy: () => null, // Don't block requests with endless retries
        lazyConnect: true,
      });
      client.on('ready', () => {
        available = true;
      });
      client.on('error', () => {
        available = false;
      });
      client.on('end', () => {
        available = false;
      });
      client.connect().catch(() => {
        available = false;
      });
    } catch {
      client = null;
    }
  }

  shared = {
    client,
    isAvailable: () => available && client !== null,
    markUnavailable: () => {
      available = false;
    },
  };
  return shared;
}
