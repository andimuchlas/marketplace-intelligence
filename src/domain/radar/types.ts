export type MarketplaceId = 'shopee' | 'tokopedia' | 'tiktok-shop' | 'lazada';

/**
 * Where an offer's numbers come from. The UI labels anything that is not `live`
 * and structured data (JSON-LD) is only emitted for real products.
 * - live:    fetched from the marketplace API for this request
 * - catalog: real product + affiliate link from the imported catalog (price as of import)
 * - sample:  generated illustration data; NOT a real listing or price
 */
export type OfferDataSource = 'live' | 'catalog' | 'sample';

export interface MarketplaceProductOffer {
  marketplaceId: MarketplaceId;
  marketplaceName: string;
  productId: string;
  title: string;
  originalPrice: number;       // Base/strikethrough price in IDR
  currentPrice: number;        // Active base selling price in IDR
  discountPercentage?: number; // e.g. 15 for 15% off
  rating: number | null;       // 1.0 - 5.0, null when unknown (never invented)
  totalSold: number;           // Volume sold
  shopName: string;
  shopCity?: string;
  isOfficialStore: boolean;    // Mall / Official / Star seller
  imageUrl: string;
  affiliateUrl: string;        // Outbound tracking link
  isLowestPrice: boolean;      // Calculated flag
  dataSource: OfferDataSource;
}

export interface PriceRadarResult {
  query: string;
  lowestPrice: number;
  highestPrice: number;
  priceDelta: number;          // Potential savings: highest - lowest
  savingsPercentage: number;   // Savings percentage e.g. 15 for 15%
  winningMarketplaceId: MarketplaceId;
  winningMarketplaceName: string;
  updatedAt: string;           // ISO 8601
  cached: boolean;
  offers: MarketplaceProductOffer[];
  /** True when any offer is generated sample data (drives the UI notice). */
  hasSampleData: boolean;
  disclaimer: string;
}

export interface MarketplaceAdapter {
  marketplaceId: MarketplaceId;
  marketplaceName: string;
  search(keyword: string): Promise<MarketplaceProductOffer[]>;
}
