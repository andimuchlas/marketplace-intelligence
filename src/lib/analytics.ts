import { track } from '@vercel/analytics';

export type AffiliatePlacement = 'search_card' | 'search_best_deal' | 'radar_grid' | 'promo_carousel';

/**
 * Funnel event: visitor left for a marketplace. Complements the server-side
 * click log with page context, so conversion can be analysed per placement and
 * per data source (live vs catalog vs sample). Never throws.
 */
export function trackAffiliateClick(props: {
  marketplace: string;
  placement: AffiliatePlacement;
  dataSource?: string;
}): void {
  try {
    track('affiliate_click', props);
  } catch {
    // Analytics must never break navigation
  }
}
