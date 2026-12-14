import type { MarketplaceConfig } from './types';

/**
 * Marketplaces change commission tables several times a year. Fee data older
 * than this is flagged to visitors and by `bun run check:fee-data` in CI.
 */
export const FEE_DATA_STALE_AFTER_DAYS = 180;

const DAY_MS = 24 * 60 * 60 * 1000;

export function feeDataAgeInDays(
  config: Pick<MarketplaceConfig, 'lastVerifiedDate'>,
  now: Date = new Date()
): number {
  const verified = new Date(`${config.lastVerifiedDate}T00:00:00+07:00`).getTime();
  if (Number.isNaN(verified)) return Number.POSITIVE_INFINITY;
  return Math.floor((now.getTime() - verified) / DAY_MS);
}

export function isFeeDataStale(
  config: Pick<MarketplaceConfig, 'lastVerifiedDate'>,
  now: Date = new Date(),
  maxAgeDays = FEE_DATA_STALE_AFTER_DAYS
): boolean {
  return feeDataAgeInDays(config, now) > maxAgeDays;
}
