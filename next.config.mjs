import path from 'node:path';
import { fileURLToPath } from 'node:url';

/**
 * Baseline security headers for every response. A full script-src CSP is not set
 * because AdSense injects scripts/iframes from many rotating Google domains; the
 * directives below are the ones that are safe with AdSense.
 */
const securityHeaders = [
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  // Clickjacking protection: only we may frame our pages.
  { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
  {
    key: 'Content-Security-Policy',
    value: "frame-ancestors 'self'; base-uri 'self'; form-action 'self'; object-src 'none'",
  },
  {
    key: 'Permissions-Policy',
    value: 'camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()',
  },
  // HSTS is already sent by Vercel (max-age=63072000). includeSubDomains/preload are
  // deliberately not added: they would also force HTTPS on every future subdomain.
];

/** @type {import('next').NextConfig} */
const nextConfig = {
  // Pin the project root: a stray lockfile in a parent directory otherwise makes
  // Next.js guess the wrong workspace root for output file tracing.
  outputFileTracingRoot: path.dirname(fileURLToPath(import.meta.url)),
  poweredByHeader: false,
  async headers() {
    return [
      { source: '/:path*', headers: securityHeaders },
      // Private surfaces must never be indexed or cached by shared caches.
      {
        source: '/admin/:path*',
        headers: [
          { key: 'X-Robots-Tag', value: 'noindex, nofollow' },
          { key: 'Cache-Control', value: 'no-store' },
        ],
      },
      {
        source: '/api/:path*',
        headers: [{ key: 'X-Robots-Tag', value: 'noindex' }],
      },
    ];
  },
  async redirects() {
    return [
      {
        source: '/radar-harga',
        destination: '/',
        permanent: true,
      },
      {
        source: '/marketplace-calculator',
        destination: '/seller/kalkulator',
        permanent: true,
      },
      {
        source: '/shopee-profit-calculator',
        destination: '/seller/kalkulator/shopee',
        permanent: true,
      },
      {
        source: '/tokopedia-profit-calculator',
        destination: '/seller/kalkulator/tokopedia',
        permanent: true,
      },
      {
        source: '/tiktok-shop-profit-calculator',
        destination: '/seller/kalkulator/tiktok-shop',
        permanent: true,
      },
      {
        source: '/lazada-profit-calculator',
        destination: '/seller/kalkulator/lazada',
        permanent: true,
      },
      {
        source: '/shopee-fee',
        destination: '/seller/biaya-admin/shopee',
        permanent: true,
      },
      {
        source: '/tokopedia-fee',
        destination: '/seller/biaya-admin/tokopedia',
        permanent: true,
      },
      {
        source: '/tiktok-shop-fee',
        destination: '/seller/biaya-admin/tiktok-shop',
        permanent: true,
      },
      {
        source: '/lazada-fee',
        destination: '/seller/biaya-admin/lazada',
        permanent: true,
      },
      {
        source: '/compare',
        destination: '/seller/komparasi-fee',
        permanent: true,
      },
      {
        source: '/compare/shopee-vs-tokopedia',
        destination: '/seller/komparasi-fee/shopee-vs-tokopedia',
        permanent: true,
      },
      {
        source: '/compare/shopee-vs-tiktok-shop',
        destination: '/seller/komparasi-fee/shopee-vs-tiktok-shop',
        permanent: true,
      },
      {
        source: '/compare/tokopedia-vs-tiktok-shop',
        destination: '/seller/komparasi-fee/tokopedia-vs-tiktok-shop',
        permanent: true,
      },
      {
        source: '/robot.txt',
        destination: '/robots.txt',
        permanent: true,
      },
    ];
  },
};

export default nextConfig;
