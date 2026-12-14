export type AdPosition = 'top' | 'bottom' | 'in-content' | 'sidebar';

export interface AdSlotConfig {
  position: AdPosition;
  label: string;
  /** Space reserved before the ad loads, to avoid layout shift (CLS). */
  minHeight: string;
  slotId?: string;
  /** AdSense data-ad-format. `vertical` suits narrow sidebar columns. */
  format: 'auto' | 'vertical' | 'rectangle' | 'horizontal';
  fullWidthResponsive: boolean;
  dimensions: {
    desktop: string;
    mobile: string;
  };
}

export const ADS_CONFIG = {
  // Global feature flag: controlled via environment variable
  enabled: process.env.NEXT_PUBLIC_ADS_ENABLED !== 'false',
  clientId: process.env.NEXT_PUBLIC_ADSENSE_CLIENT_ID || 'ca-pub-2244563747369803',
  /**
   * Developer placeholders are rendered only outside production. In production a
   * slot without a slot ID renders nothing (Auto ads, if enabled in the AdSense
   * dashboard, can still fill the page through the global script).
   */
  showPlaceholders: process.env.NODE_ENV !== 'production',
  slots: {
    top: {
      position: 'top',
      label: 'Ruang Iklan - Top Banner',
      minHeight: 'min-h-[50px] sm:min-h-[90px]',
      slotId: process.env.NEXT_PUBLIC_ADSENSE_SLOT_TOP || '',
      format: 'horizontal',
      fullWidthResponsive: true,
      dimensions: { desktop: '728x90', mobile: '320x50' },
    },
    'in-content': {
      position: 'in-content',
      label: 'Ruang Iklan - In-Content',
      minHeight: 'min-h-[250px] sm:min-h-[100px]',
      slotId: process.env.NEXT_PUBLIC_ADSENSE_SLOT_IN_CONTENT || '',
      format: 'auto',
      fullWidthResponsive: true,
      dimensions: { desktop: '728x90', mobile: '300x250' },
    },
    bottom: {
      position: 'bottom',
      label: 'Ruang Iklan - Bottom',
      minHeight: 'min-h-[250px] sm:min-h-[100px]',
      slotId: process.env.NEXT_PUBLIC_ADSENSE_SLOT_BOTTOM || '',
      format: 'auto',
      fullWidthResponsive: true,
      dimensions: { desktop: '728x90', mobile: '300x250' },
    },
    sidebar: {
      position: 'sidebar',
      label: 'Ruang Iklan - Sidebar',
      minHeight: 'min-h-[600px]',
      slotId: process.env.NEXT_PUBLIC_ADSENSE_SLOT_SIDEBAR || '',
      format: 'vertical',
      // Must stay false: the column is narrow and "full width responsive" would
      // let AdSense expand the unit out of the sidebar on wide screens.
      fullWidthResponsive: false,
      dimensions: { desktop: '160x600 / 240x400', mobile: '-' },
    },
  } as Record<AdPosition, AdSlotConfig>,
};
