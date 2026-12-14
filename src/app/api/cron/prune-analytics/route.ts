import { NextResponse } from 'next/server';
import { createHash, timingSafeEqual } from 'crypto';
import { pruneOldAnalytics } from '@/db';
import { logger } from '@/lib/observability/logger';

export const dynamic = 'force-dynamic';

function isAuthorizedCron(request: Request): boolean {
  // Vercel Cron sends "Authorization: Bearer <CRON_SECRET>" when CRON_SECRET is set.
  const secret = process.env.CRON_SECRET;
  if (!secret || secret.length < 16) return false;
  const header = request.headers.get('authorization') ?? '';
  const digest = (v: string) => createHash('sha256').update(v).digest();
  return timingSafeEqual(digest(header), digest(`Bearer ${secret}`));
}

/** Daily retention job (see vercel.json). Keeps analytics tables bounded. */
export async function GET(request: Request) {
  if (!isAuthorizedCron(request)) {
    return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
  }

  const analyticsDays = Number(process.env.ANALYTICS_RETENTION_DAYS) || 90;
  const auditDays = Number(process.env.AUDIT_RETENTION_DAYS) || 365;

  try {
    const deleted = await pruneOldAnalytics(analyticsDays, auditDays);
    logger.info('cron.prune_analytics', { analyticsDays, auditDays, deleted });
    return NextResponse.json({ success: true, deleted });
  } catch (error) {
    logger.error('cron.prune_analytics_failed', error);
    return NextResponse.json({ success: false, error: 'PRUNE_FAILED' }, { status: 500 });
  }
}
