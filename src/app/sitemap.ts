import { MetadataRoute } from 'next';
import { siteConfig } from '@/config/site';

type SitemapEntry = {
  path: string;
  changeFrequency: NonNullable<MetadataRoute.Sitemap[number]['changeFrequency']>;
  priority: number;
};

// Only list canonical URLs. Legacy paths (/shopee-fee, /compare, ...) 308-redirect
// to these via next.config.mjs and must not appear here, otherwise Search Console
// reports them as "Page with redirect" and the real pages are never submitted.
const MARKETPLACES = ['shopee', 'tokopedia', 'tiktok-shop', 'lazada'] as const;
const COMPARISONS = ['shopee-vs-tokopedia', 'shopee-vs-tiktok-shop', 'tokopedia-vs-tiktok-shop'] as const;

const ROUTES: SitemapEntry[] = [
  { path: '', changeFrequency: 'daily', priority: 1.0 },
  { path: '/seller', changeFrequency: 'weekly', priority: 0.9 },
  { path: '/seller/kalkulator', changeFrequency: 'weekly', priority: 0.9 },
  ...MARKETPLACES.map((mp) => ({
    path: `/seller/kalkulator/${mp}`,
    changeFrequency: 'weekly' as const,
    priority: 0.9,
  })),
  ...MARKETPLACES.map((mp) => ({
    path: `/seller/biaya-admin/${mp}`,
    changeFrequency: 'weekly' as const,
    priority: 0.8,
  })),
  { path: '/seller/komparasi-fee', changeFrequency: 'weekly', priority: 0.8 },
  ...COMPARISONS.map((pair) => ({
    path: `/seller/komparasi-fee/${pair}`,
    changeFrequency: 'weekly' as const,
    priority: 0.8,
  })),
  { path: '/tentang', changeFrequency: 'yearly', priority: 0.4 },
  { path: '/kontak', changeFrequency: 'yearly', priority: 0.3 },
  { path: '/kebijakan-privasi', changeFrequency: 'yearly', priority: 0.3 },
];

export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date();

  return ROUTES.map(({ path, changeFrequency, priority }) => ({
    url: `${siteConfig.url}${path}`,
    lastModified,
    changeFrequency,
    priority,
  }));
}
