import { serializeJsonLd } from '@/lib/seo/jsonLd';
import type { Metadata } from 'next';
import Link from 'next/link';
import { headers } from 'next/headers';
import { GoogleIcon } from '@/components/ui/Icon';
import { radarAggregator } from '@/domain/radar/radarAggregator';
import { normalizeRadarOffers } from '@/domain/radar/normalizer';
import { SearchCatalogContainer } from '@/components/search/SearchCatalogContainer';
import { AdSlot } from '@/components/ads/AdSlot';
import { rateLimiter } from '@/lib/security/rateLimiter';
import { getClientIp } from '@/lib/security/clientIp';
import { siteConfig } from '@/config/site';

interface SearchPageProps {
  // Next.js 15: searchParams is a Promise
  searchParams: Promise<{ q?: string | string[] }>;
}

const DEFAULT_QUERY = 'iPhone 15 128GB';
const MAX_QUERY_LENGTH = 100;

function resolveQuery(raw: string | string[] | undefined, fallback: string): string {
  const value = Array.isArray(raw) ? raw[0] : raw;
  return (value || '').trim().slice(0, MAX_QUERY_LENGTH) || fallback;
}

export async function generateMetadata({ searchParams }: SearchPageProps): Promise<Metadata> {
  const query = resolveQuery((await searchParams).q, 'Katalog Produk');
  return {
    title: `Cari & Bandingkan Harga "${query}" Termurah`,
    description: `Bandingkan harga "${query}" di Shopee, Tokopedia, TikTok Shop, dan Lazada. Dapatkan penawaran terbaik dan hemat belanja online seketika.`,
    // Search result pages are unbounded (any query) and partly sample data, so they
    // must not be indexed as standalone pages. Links on them may still be followed.
    robots: { index: false, follow: true },
    alternates: {
      canonical: `${siteConfig.url}/search?q=${encodeURIComponent(query)}`,
    },
    openGraph: {
      title: `Harga "${query}" Termurah di Marketplace Indonesia`,
      description: `Bandingkan penawaran "${query}" di Shopee, Tokopedia, TikTok Shop, dan Lazada. Cek selisih harga dan hemat sekarang.`,
      url: `${siteConfig.url}/search?q=${encodeURIComponent(query)}`,
      type: 'website',
    },
  };
}

export default async function SearchPage({ searchParams }: SearchPageProps) {
  const query = resolveQuery((await searchParams).q, DEFAULT_QUERY);

  // Server-rendered searches hit the same adapters as /api/radar/search, so they
  // need the same protection against scripted query floods.
  const rateLimit = await rateLimiter.check(getClientIp(await headers()), 'page');
  const isRateLimited = !rateLimit.allowed;
  const result = isRateLimited
    ? normalizeRadarOffers(query, [])
    : await radarAggregator.search(query);

  // Structured data only for real products: never describe sample prices as Offers.
  const realOffers = result.offers.filter((offer) => offer.dataSource !== 'sample');
  const jsonLd =
    realOffers.length > 0
      ? {
          '@context': 'https://schema.org',
          '@type': 'ItemList',
          name: `Hasil Pencarian Radar Harga untuk ${query}`,
          itemListElement: realOffers.map((offer, index) => ({
            '@type': 'ListItem',
            position: index + 1,
            item: {
              '@type': 'Product',
              name: offer.title,
              image: offer.imageUrl,
              offers: {
                '@type': 'Offer',
                priceCurrency: 'IDR',
                price: offer.currentPrice,
                url: offer.affiliateUrl,
                seller: {
                  '@type': 'Organization',
                  name: offer.shopName,
                },
              },
            },
          })),
        }
      : null;

  return (
    <>
      {jsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: serializeJsonLd(jsonLd) }}
        />
      )}

      <div className="bg-canvas min-h-screen py-5 sm:py-8">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          {/* Breadcrumbs Navigation */}
          <nav className="mb-4 flex items-center gap-1.5 text-xs text-stone-500">
            <Link
              href="/"
              className="inline-flex items-center gap-1 text-stone-600 transition-colors hover:text-stone-900"
            >
              <GoogleIcon name="home" size={15} />
              <span>Beranda</span>
            </Link>
            <GoogleIcon name="chevron_right" size={14} className="text-stone-500" />
            <span className="text-stone-500">Katalog Radar</span>
            <GoogleIcon name="chevron_right" size={14} className="text-stone-500" />
            <span className="font-semibold text-stone-900 truncate max-w-xs">
              &quot;{query}&quot;
            </span>
          </nav>

          {isRateLimited ? (
            <div
              role="alert"
              className="rounded-2xl border border-amber-200 bg-amber-50 p-6 text-sm text-amber-950"
            >
              <strong className="font-semibold">Terlalu banyak pencarian dalam waktu singkat.</strong>{' '}
              Silakan tunggu {rateLimit.resetSeconds} detik, lalu muat ulang halaman ini.
            </div>
          ) : (
            <SearchCatalogContainer initialResult={result} initialQuery={query} />
          )}

          {/* Ad Slot Bottom */}
          <div className="mt-12 flex justify-center">
            <AdSlot position="in-content" />
          </div>
        </div>
      </div>
    </>
  );
}
