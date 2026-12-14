/**
 * CI check: fails (exit 1) when any marketplace fee table is older than
 * FEE_DATA_STALE_AFTER_DAYS. Run with: bun run check:fee-data
 */
import { getAllMarketplaceConfigs } from '../src/data/marketplaces/registry';
import {
  FEE_DATA_STALE_AFTER_DAYS,
  feeDataAgeInDays,
  isFeeDataStale,
} from '../src/domain/marketplace/freshness';

const stale = getAllMarketplaceConfigs().filter((config) => isFeeDataStale(config));

for (const config of getAllMarketplaceConfigs()) {
  const age = feeDataAgeInDays(config);
  const flag = isFeeDataStale(config) ? 'STALE' : 'ok';
  console.log(`${flag.padEnd(5)} ${config.name.padEnd(12)} verified ${config.lastVerifiedDate} (${age} days ago)`);
}

if (stale.length > 0) {
  console.error(
    `\n${stale.length} marketplace fee table(s) older than ${FEE_DATA_STALE_AFTER_DAYS} days. ` +
      'Re-verify rates against the official sources and update lastVerifiedDate in src/data/marketplaces/.'
  );
  process.exit(1);
}
