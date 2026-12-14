import { neon } from '@neondatabase/serverless';
import { drizzle } from 'drizzle-orm/neon-http';
import { sql, desc, lt } from 'drizzle-orm';
import { createHash } from 'crypto';
import * as schema from './schema';
import { MarketplaceProductOffer } from '@/domain/radar/types';
import { logger } from '@/lib/observability/logger';

const databaseUrl = process.env.DATABASE_URL;

// Initialize Drizzle client if DATABASE_URL is present
export const db = databaseUrl ? drizzle(neon(databaseUrl), { schema }) : null;

/**
 * Record a search query asynchronously (fire-and-forget)
 */
export async function recordSearchQuery(query: string): Promise<void> {
  if (!db) return;
  const cleanQuery = query.trim().toLowerCase();
  if (!cleanQuery) return;

  try {
    await db
      .insert(schema.trendingSearches)
      .values({
        query: cleanQuery,
        searchCount: 1,
        lastSearchedAt: new Date(),
      })
      .onConflictDoUpdate({
        target: schema.trendingSearches.query,
        set: {
          searchCount: sql`${schema.trendingSearches.searchCount} + 1`,
          lastSearchedAt: new Date(),
        },
      });
  } catch (err) {
    logger.warn('db.record_search_failed', { error: String(err) });
  }
}

/**
 * Record historical price snapshots for price change intelligence
 */
export async function recordPriceSnapshots(
  query: string,
  offers: MarketplaceProductOffer[]
): Promise<void> {
  // Never persist generated sample prices as "price history".
  const realOffers = offers.filter((offer) => offer.dataSource !== 'sample');
  if (!db || realOffers.length === 0) return;

  try {
    const rows = realOffers.map((offer) => ({
      query: query.trim().toLowerCase(),
      marketplace: offer.marketplaceId,
      productId: offer.productId,
      productTitle: offer.title,
      price: offer.currentPrice,
      createdAt: new Date(),
    }));

    await db.insert(schema.priceSnapshots).values(rows);
  } catch (err) {
    logger.warn('db.record_snapshots_failed', { error: String(err) });
  }
}

/**
 * Record an outbound affiliate click
 */
export async function recordAffiliateClick(
  marketplace: string,
  productId: string,
  query?: string,
  clientIpHash?: string
): Promise<void> {
  if (!db) return;

  try {
    await db.insert(schema.affiliateClicks).values({
      marketplace,
      productId,
      query: query?.trim().toLowerCase() || null,
      clientIpHash: clientIpHash || null,
      createdAt: new Date(),
    });
  } catch (err) {
    logger.warn('db.record_click_failed', { error: String(err) });
  }
}

/**
 * Get top trending searches for the consumer discovery pill
 */
export async function getTopTrendingSearches(limit = 8): Promise<string[]> {
  if (!db) return [];

  try {
    const rows = await db
      .select({ query: schema.trendingSearches.query })
      .from(schema.trendingSearches)
      .orderBy(desc(schema.trendingSearches.searchCount))
      .limit(limit);

    return rows.map((r) => r.query);
  } catch {
    return [];
  }
}

/**
 * One-way, salted IP hash for audit/analytics. Returns null when IP_HASH_SALT is
 * not configured: an unsalted hash of an IPv4 address is trivially reversible.
 */
export function hashClientIp(ip: string): string | null {
  const salt = process.env.IP_HASH_SALT;
  if (!salt || !ip || ip === 'unknown') return null;
  return createHash('sha256').update(`${salt}:${ip}`).digest('hex').slice(0, 32);
}

export type AdminAuditAction = 'create' | 'update' | 'delete' | 'login' | 'login_failed';

/** Append-only audit trail for the admin CMS. Never throws. */
export async function recordAdminAudit(entry: {
  action: AdminAuditAction;
  promotionId?: number | null;
  details?: Record<string, unknown>;
  clientIp?: string;
}): Promise<void> {
  if (!db) return;
  try {
    await db.insert(schema.adminAuditLog).values({
      action: entry.action,
      promotionId: entry.promotionId ?? null,
      details: entry.details ?? null,
      clientIpHash: entry.clientIp ? hashClientIp(entry.clientIp) : null,
    });
  } catch (err) {
    logger.warn('db.record_audit_failed', { error: String(err) });
  }
}

export interface PruneResult {
  priceSnapshots: number;
  affiliateClicks: number;
  adminAuditLog: number;
}

/**
 * Deletes analytics rows older than the retention windows so tables stay bounded.
 * Audit entries are kept longer than analytics on purpose.
 */
export async function pruneOldAnalytics(
  analyticsRetentionDays = 90,
  auditRetentionDays = 365
): Promise<PruneResult | null> {
  if (!db) return null;
  const day = 24 * 60 * 60 * 1000;
  const analyticsCutoff = new Date(Date.now() - analyticsRetentionDays * day);
  const auditCutoff = new Date(Date.now() - auditRetentionDays * day);

  const [snapshots, clicks, audit] = await Promise.all([
    db
      .delete(schema.priceSnapshots)
      .where(lt(schema.priceSnapshots.createdAt, analyticsCutoff))
      .returning({ id: schema.priceSnapshots.id }),
    db
      .delete(schema.affiliateClicks)
      .where(lt(schema.affiliateClicks.createdAt, analyticsCutoff))
      .returning({ id: schema.affiliateClicks.id }),
    db
      .delete(schema.adminAuditLog)
      .where(lt(schema.adminAuditLog.createdAt, auditCutoff))
      .returning({ id: schema.adminAuditLog.id }),
  ]);

  return {
    priceSnapshots: snapshots.length,
    affiliateClicks: clicks.length,
    adminAuditLog: audit.length,
  };
}
