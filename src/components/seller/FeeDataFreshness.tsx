import { GoogleIcon } from '@/components/ui/Icon';
import { getMarketplaceConfig } from '@/data/marketplaces/registry';
import { isFeeDataStale } from '@/domain/marketplace/freshness';
import { formatVerifiedDate } from '@/lib/formatting/date';
import type { MarketplaceId } from '@/domain/radar/types';

/**
 * Shows when a marketplace's fee table was last verified, and warns clearly when
 * that date is old enough that the rates have likely changed.
 */
export function FeeDataFreshness({ marketplaceId }: { marketplaceId: MarketplaceId }) {
  const config = getMarketplaceConfig(marketplaceId);
  const verified = formatVerifiedDate(config.lastVerifiedDate);

  if (isFeeDataStale(config)) {
    return (
      <div
        role="note"
        className="my-4 flex items-start gap-2.5 rounded-xl border border-amber-300 bg-amber-50 p-3.5 text-sm leading-relaxed text-amber-950"
      >
        <GoogleIcon name="history" size={18} className="mt-0.5 shrink-0 text-amber-700" />
        <p>
          <strong className="font-semibold">Tarif {config.name} terakhir diverifikasi {verified}.</strong>{' '}
          Kemungkinan sudah ada perubahan sejak tanggal tersebut. Gunakan hasil sebagai perkiraan dan
          cocokkan dengan{' '}
          <a
            href={config.sourceUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="font-semibold underline underline-offset-2"
          >
            sumber resmi {config.name}
          </a>
          .
        </p>
      </div>
    );
  }

  return (
    <p className="my-4 flex items-center gap-1.5 text-sm text-primary-600">
      <GoogleIcon name="verified" size={16} className="text-emerald-700" />
      Tarif {config.name} terakhir diverifikasi {verified}.
    </p>
  );
}
