import { MarketplaceAdapter, MarketplaceProductOffer } from '../types';
import { generateMarketplaceMockCatalog } from '../mockCatalog';
import { logger } from '@/lib/observability/logger';

export class TikTokShopAdapter implements MarketplaceAdapter {
  readonly marketplaceId = 'tiktok-shop';
  readonly marketplaceName = 'TikTok Shop';

  async search(keyword: string): Promise<MarketplaceProductOffer[]> {
    const appKey = process.env.TIKTOK_SHOP_APP_KEY;
    const accessToken = process.env.TIKTOK_SHOP_ACCESS_TOKEN;

    if (appKey && accessToken) {
      try {
        const res = await this.fetchTikTokAPI(keyword, appKey, accessToken);
        if (res.length > 0) return res;
      } catch (err) {
        logger.warn('radar.adapter_live_failed', { marketplace: 'tiktok-shop', error: String(err) });
      }
    }

    return this.generateMockOffer(keyword);
  }

  private async fetchTikTokAPI(
    keyword: string,
    appKey: string,
    accessToken: string
  ): Promise<MarketplaceProductOffer[]> {
    const endpoint = `https://open-api.tiktokglobalshop.com/api/affiliate/products/search?keyword=${encodeURIComponent(
      keyword
    )}&app_key=${appKey}`;

    const response = await fetch(endpoint, {
      method: 'GET',
      headers: {
        'x-tts-access-token': accessToken,
      },
      signal: AbortSignal.timeout(4000),
    });

    if (!response.ok) {
      throw new Error(`TikTok Shop API status ${response.status}`);
    }

    const json = await response.json();
    const products = json?.data?.products || [];

    return products.map((item: any) => ({
      marketplaceId: this.marketplaceId,
      marketplaceName: this.marketplaceName,
      productId: String(item.id),
      title: item.title,
      originalPrice: Math.round(item.original_price?.amount || item.price?.amount),
      currentPrice: Math.round(item.price?.amount),
      discountPercentage: 10,
      rating: Number(item.rating) || null,
      totalSold: Number(item.sales) || 0,
      shopName: item.seller_name || 'Toko TikTok Shop',
      shopCity: undefined,
      isOfficialStore: false,
      imageUrl: item.cover_image || 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=300',
      affiliateUrl: item.affiliate_url || `https://shop.tiktok.com/search?q=${encodeURIComponent(keyword)}`,
      isLowestPrice: false,
      dataSource: 'live' as const,
    }));
  }

  private generateMockOffer(keyword: string): MarketplaceProductOffer[] {
    return generateMarketplaceMockCatalog(this.marketplaceId, keyword);
  }
}

export const tiktokShopAdapter = new TikTokShopAdapter();
