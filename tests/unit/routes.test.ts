import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { NextRequest } from 'next/server';
import { rateLimiter } from '@/lib/security/rateLimiter';
import {
  ADMIN_SESSION_COOKIE,
  ADMIN_SESSION_TTL_SECONDS,
  checkAdminAuth,
  createAdminSessionToken,
  verifyAdminSessionToken,
} from '@/lib/security/adminAuth';
import { isFeeDataStale, feeDataAgeInDays } from '@/domain/marketplace/freshness';

const SECRET = 'test-admin-secret-0123456789';
const BASE = 'http://localhost:3000';

beforeEach(() => {
  rateLimiter.clearMemory();
});

describe('GET /api/radar/click', () => {
  const call = async (params: Record<string, string>) => {
    const { GET } = await import('@/app/api/radar/click/route');
    const url = `${BASE}/api/radar/click?${new URLSearchParams(params)}`;
    return GET(new NextRequest(url, { headers: { 'x-real-ip': '10.1.1.1' } }));
  };

  it('redirects to an allowed marketplace URL with noindex', async () => {
    const res = await call({
      marketplace: 'shopee',
      productId: '1',
      targetUrl: 'https://s.shopee.co.id/abc',
    });
    expect(res.status).toBe(302);
    expect(res.headers.get('location')).toBe('https://s.shopee.co.id/abc');
    expect(res.headers.get('x-robots-tag')).toContain('noindex');
  });

  it('refuses to redirect to a foreign domain (no open redirect)', async () => {
    const res = await call({ marketplace: 'x', productId: '1', targetUrl: 'https://evil.example.com' });
    expect(res.status).toBe(400);
    expect(res.headers.get('location')).toBeNull();
  });

  it('rejects missing parameters', async () => {
    const res = await call({ marketplace: 'shopee' });
    expect(res.status).toBe(400);
  });
});

describe('GET /api/radar/search', () => {
  const call = async (query: string) => {
    const { GET } = await import('@/app/api/radar/search/route');
    return GET(
      new NextRequest(`${BASE}/api/radar/search?${query}`, { headers: { 'x-real-ip': '10.2.2.2' } })
    );
  };

  it('validates the query length', async () => {
    const res = await call('q=a');
    expect(res.status).toBe(400);
  });

  it('labels every offer with its data source', async () => {
    const res = await call('q=sandal');
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.data.offers.length).toBeGreaterThan(0);
    for (const offer of body.data.offers) {
      expect(['live', 'catalog', 'sample']).toContain(offer.dataSource);
    }
    expect(typeof body.data.hasSampleData).toBe('boolean');
  });

  it('ignores the removed skipCache switch (cache cannot be bypassed publicly)', async () => {
    await call('q=hoodie%20polos');
    const res = await call('q=hoodie%20polos&skipCache=true');
    const body = await res.json();
    expect(body.data.cached).toBe(true);
  });
});

describe('admin session tokens', () => {
  const original = process.env.ADMIN_SECRET_KEY;
  beforeEach(() => {
    process.env.ADMIN_SECRET_KEY = SECRET;
  });
  afterEach(() => {
    process.env.ADMIN_SECRET_KEY = original;
  });

  it('accepts a fresh token and rejects an expired one', () => {
    const now = Date.now();
    const token = createAdminSessionToken(now)!;
    expect(verifyAdminSessionToken(token, now)).toBe(true);
    expect(verifyAdminSessionToken(token, now + (ADMIN_SESSION_TTL_SECONDS + 1) * 1000)).toBe(false);
  });

  it('rejects tampered tokens and tokens signed with another secret', () => {
    const token = createAdminSessionToken()!;
    const [v, exp, sig] = token.split('.');
    expect(verifyAdminSessionToken(`${v}.${Number(exp) + 3600}.${sig}`)).toBe(false);
    process.env.ADMIN_SECRET_KEY = 'another-secret-0123456789';
    expect(verifyAdminSessionToken(token)).toBe(false);
  });

  it('requires same-origin for cookie-authenticated writes (CSRF)', () => {
    const cookie = `${ADMIN_SESSION_COOKIE}=${createAdminSessionToken()}`;
    const crossSite = new Request(`${BASE}/api/admin/promotions`, {
      method: 'POST',
      headers: { cookie, origin: 'https://evil.example.com' },
    });
    const sameSite = new Request(`${BASE}/api/admin/promotions`, {
      method: 'POST',
      headers: { cookie, origin: BASE },
    });
    const read = new Request(`${BASE}/api/admin/promotions`, { headers: { cookie } });
    expect(checkAdminAuth(crossSite)).toBe('csrf_rejected');
    expect(checkAdminAuth(sameSite)).toBe('ok');
    expect(checkAdminAuth(read)).toBe('ok');
  });
});

describe('/api/admin/session', () => {
  const original = process.env.ADMIN_SECRET_KEY;
  beforeEach(() => {
    process.env.ADMIN_SECRET_KEY = SECRET;
  });
  afterEach(() => {
    process.env.ADMIN_SECRET_KEY = original;
  });

  const login = async (key: string, ip = '10.3.3.3') => {
    const { POST } = await import('@/app/api/admin/session/route');
    return POST(
      new Request(`${BASE}/api/admin/session`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-real-ip': ip },
        body: JSON.stringify({ key }),
      })
    );
  };

  it('sets an httpOnly, SameSite=Strict session cookie for the right key', async () => {
    const res = await login(SECRET);
    expect(res.status).toBe(200);
    const setCookie = res.headers.get('set-cookie') ?? '';
    expect(setCookie).toContain(`${ADMIN_SESSION_COOKIE}=`);
    expect(setCookie.toLowerCase()).toContain('httponly');
    expect(setCookie.toLowerCase()).toContain('samesite=strict');
    expect(setCookie).not.toContain(SECRET);
  });

  it('rejects a wrong key without setting a cookie', async () => {
    const res = await login('wrong-key');
    expect(res.status).toBe(401);
    expect(res.headers.get('set-cookie')).toBeNull();
  });

  it('locks out brute force after 5 attempts per IP', async () => {
    for (let i = 0; i < 5; i++) await login('wrong', '10.4.4.4');
    const res = await login(SECRET, '10.4.4.4');
    expect(res.status).toBe(429);
  });
});

describe('/api/admin/promotions guard', () => {
  const original = process.env.ADMIN_SECRET_KEY;
  afterEach(() => {
    process.env.ADMIN_SECRET_KEY = original;
  });

  it('is disabled (503) without a configured secret', async () => {
    delete process.env.ADMIN_SECRET_KEY;
    const { GET } = await import('@/app/api/admin/promotions/route');
    const res = await GET(
      new Request(`${BASE}/api/admin/promotions`, {
        headers: { authorization: 'Bearer market-intel-admin-2025' },
      })
    );
    expect(res.status).toBe(503);
  });

  it('returns 401 without credentials', async () => {
    process.env.ADMIN_SECRET_KEY = SECRET;
    const { GET } = await import('@/app/api/admin/promotions/route');
    const res = await GET(new Request(`${BASE}/api/admin/promotions`));
    expect(res.status).toBe(401);
  });
});

describe('GET /api/cron/prune-analytics', () => {
  it('rejects calls without the cron secret', async () => {
    const { GET } = await import('@/app/api/cron/prune-analytics/route');
    const res = await GET(new Request(`${BASE}/api/cron/prune-analytics`));
    expect(res.status).toBe(401);
  });
});

describe('sitemap', () => {
  it('lists only canonical URLs (no redirecting legacy paths)', async () => {
    const { default: sitemap } = await import('@/app/sitemap');
    const urls = sitemap().map((entry) => new URL(entry.url).pathname);
    for (const legacy of ['/shopee-fee', '/compare', '/radar-harga', '/marketplace-calculator']) {
      expect(urls).not.toContain(legacy);
    }
    expect(urls).toContain('/seller/kalkulator/shopee');
    expect(urls).toContain('/kebijakan-privasi');
  });
});

describe('fee data freshness', () => {
  const now = new Date('2026-12-14T00:00:00+07:00');

  it('computes age in days and flags data older than the threshold', () => {
    expect(feeDataAgeInDays({ lastVerifiedDate: '2026-12-01' }, now)).toBe(13);
    expect(isFeeDataStale({ lastVerifiedDate: '2026-12-01' }, now)).toBe(false);
    expect(isFeeDataStale({ lastVerifiedDate: '2025-01-15' }, now)).toBe(true);
  });

  it('treats an unparseable date as stale', () => {
    expect(isFeeDataStale({ lastVerifiedDate: 'unknown' }, now)).toBe(true);
  });
});
