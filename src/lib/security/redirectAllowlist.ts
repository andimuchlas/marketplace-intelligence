/**
 * Registrable domains the click-tracking redirect may send users to.
 * A host matches if it equals an entry or is a subdomain of it
 * (e.g. `s.shopee.co.id` matches `shopee.co.id`).
 *
 * Add a domain here before using it as an affiliate destination; anything else
 * is rejected so /api/radar/click cannot be abused as an open redirect.
 */
export const ALLOWED_REDIRECT_DOMAINS = [
  // Shopee
  'shopee.co.id',
  'shp.ee',
  // Tokopedia
  'tokopedia.com',
  'tokopedia.link',
  'tkp.me',
  // TikTok Shop
  'tiktok.com',
  // Lazada
  'lazada.co.id',
] as const;

function hostMatches(host: string, domain: string): boolean {
  return host === domain || host.endsWith(`.${domain}`);
}

/**
 * Returns the normalized URL if it is an https/http link to an allowed marketplace
 * domain, otherwise null.
 */
export function parseAllowedRedirect(rawUrl: string): URL | null {
  let url: URL;
  try {
    url = new URL(rawUrl);
  } catch {
    return null;
  }

  if (url.protocol !== 'https:' && url.protocol !== 'http:') return null;
  // Reject credentials in the URL (https://shopee.co.id@evil.com is parsed safely by URL,
  // but userinfo has no legitimate use here).
  if (url.username || url.password) return null;

  const host = url.hostname.toLowerCase().replace(/\.$/, '');
  return ALLOWED_REDIRECT_DOMAINS.some((domain) => hostMatches(host, domain)) ? url : null;
}
