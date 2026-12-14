'use client';

import { GoogleIcon } from '@/components/ui/Icon';
import { TRENDING_PRODUCTS, TrendingProductItem } from '@/data/radar/trendingProducts';
import { formatRupiah } from '@/lib/formatting/currency';

interface CuratedTrendingGridProps {
  onSelectProduct: (productName: string) => void;
}

export function CuratedTrendingGrid({ onSelectProduct }: CuratedTrendingGridProps) {
  return (
    <div id="trending" className="w-full scroll-mt-24">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-primary-500">
            <GoogleIcon name="local_fire_department" size={16} className="text-amber-500" />
            Produk Terpopuler Minggu Ini
          </h2>
          <p className="mt-0.5 text-xs text-primary-500">
            Klik salah satu produk untuk membandingkan harga langsung di 4 marketplace.
          </p>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        {TRENDING_PRODUCTS.map((item: TrendingProductItem) => (
          <button
            key={item.slug}
            type="button"
            onClick={() => onSelectProduct(item.name)}
            className="group flex flex-col justify-between rounded-xl border border-stone-200 bg-white p-4 text-left shadow-subtle transition-all hover:-translate-y-0.5 hover:border-emerald-500 hover:shadow-card active:scale-[0.99]"
          >
            <div>
              <div className="flex items-center justify-between">
                <span className="rounded bg-stone-100 px-2 py-0.5 text-[11px] font-semibold text-primary-600">
                  {item.category}
                </span>
                <span className="inline-flex items-center text-[11px] font-bold text-emerald-700">
                  <GoogleIcon name={item.badgeIcon} size={13} className="mr-1 text-emerald-600" />
                  {item.badge}
                </span>
              </div>

              <p className="mt-2.5 font-display text-xs font-bold leading-snug text-primary-900 group-hover:text-emerald-700 transition-colors line-clamp-2">
                {item.name}
              </p>
            </div>

            <div className="mt-3 flex items-center justify-between border-t border-stone-100 pt-2.5">
              <div>
                <span className="text-[11px] text-primary-500">Mulai dari:</span>
                <div className="font-mono text-xs font-bold text-primary-900 tabular-nums">
                  {formatRupiah(item.estimatedBasePrice)}
                </div>
              </div>
              <span className="flex items-center text-xs font-semibold text-emerald-700 group-hover:translate-x-0.5 transition-transform">
                Bandingkan <GoogleIcon name="arrow_forward" size={13} className="ml-1" />
              </span>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}
