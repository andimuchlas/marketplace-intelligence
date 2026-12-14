/**
 * Resolves the client IP for rate limiting, per hosting platform.
 *
 * A header is only trustworthy if the platform's edge sets or overwrites it;
 * anything else can be forged by the caller to dodge rate limits:
 * - Vercel (env VERCEL=1): `x-real-ip` is set by the Vercel edge.
 * - Render (env RENDER=true): traffic passes through Cloudflare, which
 *   overwrites `cf-connecting-ip` / `true-client-ip` with the real client IP.
 * - Elsewhere: the LAST `x-forwarded-for` hop is the one appended by our own
 *   proxy; the first hop is client-supplied and therefore never used.
 */
export function getClientIp(
  headers: Headers,
  env: Record<string, string | undefined> = process.env
): string {
  const header = (name: string) => headers.get(name)?.trim() || null;

  if (env.VERCEL === '1') {
    const ip = header('x-real-ip');
    if (ip) return ip;
  } else if (env.RENDER === 'true') {
    const ip = header('cf-connecting-ip') ?? header('true-client-ip');
    if (ip) return ip;
  } else {
    // Unknown platform / local: x-real-ip is commonly set by nginx-style proxies.
    const ip = header('x-real-ip');
    if (ip) return ip;
  }

  const forwardedFor = headers.get('x-forwarded-for');
  if (forwardedFor) {
    const hops = forwardedFor.split(',').map((h) => h.trim()).filter(Boolean);
    const last = hops[hops.length - 1];
    if (last) return last;
  }

  return 'unknown';
}
