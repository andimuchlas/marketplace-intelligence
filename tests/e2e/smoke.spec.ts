import { test, expect } from '@playwright/test';

test.describe('buyer flow', () => {
  test('searching on the home page updates the comparison in place', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Bandingkan Harga');

    const input = page.locator('#search form input').first();
    await input.fill('sandal');
    await input.press('Enter');

    await expect(page.locator('#search')).toContainText('"sandal"');
    await expect(page.locator('#search a[href^="/api/radar/click?"]').first()).toBeVisible();
  });

  test('the catalog page lists offers with tracked outbound links', async ({ page }) => {
    await page.goto('/search?q=sandal');
    const buyLinks = page.locator('a[href^="/api/radar/click?"]');
    await expect(buyLinks.first()).toBeVisible();
    expect(await buyLinks.count()).toBeGreaterThan(0);
  });

  test('search pages are noindex and do not expose a raw query as HTML', async ({ page }) => {
    const payload = '</script><script>window.__xss=1</script>';
    await page.goto(`/search?q=${encodeURIComponent(payload)}`);
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/);
    expect(await page.evaluate(() => (window as unknown as { __xss?: number }).__xss)).toBeUndefined();
  });

  test('sample data is labelled whenever it is shown', async ({ page }) => {
    await page.goto('/search?q=iPhone%2015%20128GB');
    const sampleBadges = page.getByText('Data contoh', { exact: true });
    if ((await sampleBadges.count()) > 0) {
      await expect(page.getByText('Sebagian hasil adalah data contoh.')).toBeVisible();
    }
  });
});

test.describe('seller flow', () => {
  test('profit calculator recalculates when the selling price changes', async ({ page }) => {
    await page.goto('/seller/kalkulator/shopee');
    const profit = page.getByTestId('net-profit');
    await expect(profit).toBeVisible();
    const before = await profit.innerText();

    const price = page.locator('#sellingPrice');
    await price.fill('');
    await price.pressSequentially('250000');
    await expect(profit).not.toHaveText(before);
  });
});

test.describe('site basics', () => {
  test('legal pages are linked from the footer', async ({ page }) => {
    await page.goto('/');
    const footer = page.locator('footer');
    for (const name of ['Tentang Kami', 'Kontak', 'Kebijakan Privasi']) {
      await expect(footer.getByRole('link', { name })).toBeVisible();
    }
    await footer.getByRole('link', { name: 'Kebijakan Privasi' }).click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Kebijakan Privasi');
    await expect(page.getByText('Google AdSense', { exact: false }).first()).toBeVisible();
  });

  test('security headers are present', async ({ request }) => {
    const res = await request.get('/');
    const headers = res.headers();
    expect(headers['x-content-type-options']).toBe('nosniff');
    expect(headers['x-frame-options']).toBe('SAMEORIGIN');
    expect(headers['content-security-policy']).toContain("frame-ancestors 'self'");
    expect(headers['x-powered-by']).toBeUndefined();
  });

  test('the affiliate click endpoint refuses foreign redirect targets', async ({ request }) => {
    const res = await request.get(
      '/api/radar/click?marketplace=x&productId=1&targetUrl=https%3A%2F%2Fevil.example.com',
      { maxRedirects: 0 }
    );
    expect(res.status()).toBe(400);
  });
});
