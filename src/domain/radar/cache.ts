import { getOptionalRedis } from '@/lib/redis';

interface CacheEntry<T> {
  value: T;
  expiresAt: number;
}

/** Max entries kept in the in-memory fallback (oldest evicted first). */
const MEMORY_MAX_ENTRIES = 500;

class RadarCacheService {
  private redis = getOptionalRedis();
  private memoryCache = new Map<string, CacheEntry<unknown>>();

  async get<T>(key: string): Promise<T | null> {
    // 1. Try Redis
    const { client } = this.redis;
    if (client && this.redis.isAvailable()) {
      try {
        const raw = await client.get(key);
        if (raw) {
          return JSON.parse(raw) as T;
        }
        return null;
      } catch {
        this.redis.markUnavailable();
      }
    }

    // 2. In-Memory Fallback
    const entry = this.memoryCache.get(key);
    if (!entry) return null;

    if (Date.now() > entry.expiresAt) {
      this.memoryCache.delete(key);
      return null;
    }

    return entry.value as T;
  }

  async set<T>(key: string, value: T, ttlSeconds: number = 3600): Promise<void> {
    const serialized = JSON.stringify(value);

    // 1. Try Redis
    const { client } = this.redis;
    if (client && this.redis.isAvailable()) {
      try {
        await client.set(key, serialized, 'EX', ttlSeconds);
        return;
      } catch {
        this.redis.markUnavailable();
      }
    }

    // 2. In-Memory Fallback (bounded: Map keeps insertion order, so evict the oldest)
    this.memoryCache.delete(key);
    if (this.memoryCache.size >= MEMORY_MAX_ENTRIES) {
      const oldestKey = this.memoryCache.keys().next().value;
      if (oldestKey !== undefined) this.memoryCache.delete(oldestKey);
    }
    this.memoryCache.set(key, {
      value,
      expiresAt: Date.now() + ttlSeconds * 1000,
    });
  }

  async del(key: string): Promise<void> {
    const { client } = this.redis;
    if (client && this.redis.isAvailable()) {
      try {
        await client.del(key);
      } catch {
        this.redis.markUnavailable();
      }
    }
    this.memoryCache.delete(key);
  }

  // Clear memory cache (useful for unit tests)
  clearMemory(): void {
    this.memoryCache.clear();
  }
}

export const radarCache = new RadarCacheService();
