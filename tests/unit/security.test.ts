import { describe, it, expect, afterEach } from 'vitest';
import { serializeJsonLd } from '@/lib/seo/jsonLd';
import { checkAdminAuth } from '@/lib/security/adminAuth';
import { parseAllowedRedirect } from '@/lib/security/redirectAllowlist';
import { getClientIp } from '@/lib/security/clientIp';
import { PromotionCreateSchema, PromotionUpdateSchema } from '@/lib/validation/promotion';

describe('serializeJsonLd', () => {
  it('cannot be broken out of a <script> element', () => {
    const out = serializeJsonLd({ name: '</script><script>alert(1)</script>' });
    expect(out).not.toContain('</script');
    expect(out).not.toContain('<');
    // Still valid JSON that round-trips to the original value
    expect(JSON.parse(out).name).toBe('</script><script>alert(1)</script>');
  });

  it('escapes & and JS line separators', () => {
    const out = serializeJsonLd({ a: 'x & y\u2028z' });
    expect(out).not.toMatch(/[&\u2028]/);
    expect(JSON.parse(out).a).toBe('x & y\u2028z');
  });
});

describe('checkAdminAuth', () => {
  const original = process.env.ADMIN_SECRET_KEY;
  afterEach(() => {
    process.env.ADMIN_SECRET_KEY = original;
  });

  const req = (headers: Record<string, string>) =>
    new Request('http://localhost/api/admin/promotions', { headers });

  it('is disabled when no secret is configured (no hardcoded fallback)', () => {
    delete process.env.ADMIN_SECRET_KEY;
    expect(checkAdminAuth(req({ authorization: 'Bearer market-intel-admin-2025' }))).toBe(
      'not_configured'
    );
  });

  it('is disabled when the secret is too short', () => {
    process.env.ADMIN_SECRET_KEY = 'short';
    expect(checkAdminAuth(req({ authorization: 'Bearer short' }))).toBe('not_configured');
  });

  it('accepts the configured secret via Bearer or x-admin-key', () => {
    process.env.ADMIN_SECRET_KEY = 'a-very-long-test-secret-123';
    expect(checkAdminAuth(req({ authorization: 'Bearer a-very-long-test-secret-123' }))).toBe('ok');
    expect(checkAdminAuth(req({ 'x-admin-key': 'a-very-long-test-secret-123' }))).toBe('ok');
  });

  it('rejects wrong or missing keys', () => {
    process.env.ADMIN_SECRET_KEY = 'a-very-long-test-secret-123';
    expect(checkAdminAuth(req({ authorization: 'Bearer wrong' }))).toBe('unauthorized');
    expect(checkAdminAuth(req({}))).toBe('unauthorized');
  });
});

describe('parseAllowedRedirect', () => {
  it.each([
    'https://s.shopee.co.id/113B8IgsYJ',
    'https://shopee.co.id/search?keyword=hp',
    'https://www.tokopedia.com/search?q=hp',
    'https://www.tiktok.com/search?q=hp',
    'https://www.lazada.co.id/catalog/?q=hp',
  ])('allows marketplace URL %s', (url) => {
    expect(parseAllowedRedirect(url)).not.toBeNull();
  });

  it.each([
    'https://evil.example.com/phish',
    'https://shopee.co.id.evil.com/',
    'https://evilshopee.co.id/',
    'https://shopee.co.id@evil.com/',
    'javascript:alert(1)',
    '//evil.com',
    'not a url',
  ])('rejects %s', (url) => {
    expect(parseAllowedRedirect(url)).toBeNull();
  });
});

describe('getClientIp', () => {
  it('on Vercel uses x-real-ip set by the edge', () => {
    const h = new Headers({ 'x-real-ip': '1.1.1.1', 'x-forwarded-for': '6.6.6.6, 1.1.1.1' });
    expect(getClientIp(h, { VERCEL: '1' })).toBe('1.1.1.1');
  });

  it('on Vercel ignores a forged cf-connecting-ip', () => {
    const h = new Headers({ 'x-real-ip': '1.1.1.1', 'cf-connecting-ip': '6.6.6.6' });
    expect(getClientIp(h, { VERCEL: '1' })).toBe('1.1.1.1');
  });

  it('on Render uses the Cloudflare client IP and ignores a forged x-real-ip', () => {
    const h = new Headers({
      'cf-connecting-ip': '3.3.3.3',
      'x-real-ip': '6.6.6.6',
      'x-forwarded-for': '6.6.6.6, 3.3.3.3',
    });
    expect(getClientIp(h, { RENDER: 'true' })).toBe('3.3.3.3');
  });

  it('ignores the client-supplied first x-forwarded-for hop', () => {
    const h = new Headers({ 'x-forwarded-for': '6.6.6.6, 2.2.2.2' });
    expect(getClientIp(h, {})).toBe('2.2.2.2');
  });

  it('falls back to a constant when no header is present', () => {
    expect(getClientIp(new Headers(), {})).toBe('unknown');
  });
});

describe('PromotionCreateSchema', () => {
  const valid = {
    title: 'Promo',
    marketplace: 'shopee',
    imageUrl: 'https://images.example.com/a.jpg',
    targetUrl: 'https://s.shopee.co.id/abc',
  };

  it('applies defaults to a minimal valid payload', () => {
    const parsed = PromotionCreateSchema.parse(valid);
    expect(parsed.badge).toBe('Diskon Kilat');
    expect(parsed.type).toBe('product_spotlight');
    expect(parsed.isActive).toBe(true);
    expect(parsed.sortOrder).toBe(0);
  });

  it('rejects javascript: URLs', () => {
    expect(PromotionCreateSchema.safeParse({ ...valid, targetUrl: 'javascript:alert(1)' }).success).toBe(
      false
    );
    expect(PromotionCreateSchema.safeParse({ ...valid, imageUrl: 'javascript:alert(1)' }).success).toBe(
      false
    );
  });

  it('rejects unknown marketplaces, non-numeric prices and unknown fields', () => {
    expect(PromotionCreateSchema.safeParse({ ...valid, marketplace: 'amazon' }).success).toBe(false);
    expect(PromotionCreateSchema.safeParse({ ...valid, dealPrice: 'abc' }).success).toBe(false);
    expect(PromotionCreateSchema.safeParse({ ...valid, id: 5 }).success).toBe(false);
  });

  it('accepts numeric-string prices and empty strings as null', () => {
    const parsed = PromotionCreateSchema.parse({ ...valid, originalPrice: '1000', dealPrice: '', subtitle: '' });
    expect(parsed.originalPrice).toBe(1000);
    expect(parsed.dealPrice).toBeNull();
    expect(parsed.subtitle).toBeNull();
  });

  it('update schema does not inject defaults into partial updates', () => {
    const parsed = PromotionUpdateSchema.parse({ id: 3, isActive: false });
    expect(parsed).toEqual({ id: 3, isActive: false });
  });
});
