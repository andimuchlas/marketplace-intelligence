'use client';

import { useEffect, useRef } from 'react';
import { ADS_CONFIG, AdPosition } from '@/config/ads';
import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

interface AdSlotProps {
  position: AdPosition;
  className?: string;
  slotId?: string;
}

declare global {
  interface Window {
    adsbygoogle?: Array<Record<string, unknown>>;
  }
}

/**
 * A single AdSense unit.
 *
 * - The adsbygoogle.js library is loaded ONCE in the root layout; this component
 *   must not inject it again.
 * - In production, a slot without a slot ID renders nothing instead of a
 *   developer placeholder.
 * - The "Iklan" label sits above the unit (never overlapping the creative), and
 *   the whole wrapper collapses when AdSense reports the slot as unfilled
 *   (see `.ad-slot` rules in globals.css).
 */
export function AdSlot({ position, className, slotId }: AdSlotProps) {
  const insRef = useRef<HTMLModElement>(null);

  const slot = ADS_CONFIG.slots[position];
  const actualSlotId = slotId || slot?.slotId || '';
  const clientId = ADS_CONFIG.clientId;
  const canServeAd = ADS_CONFIG.enabled && Boolean(slot && clientId && actualSlotId);

  // Hooks must run unconditionally (Rules of Hooks); the guard lives inside.
  useEffect(() => {
    const ins = insRef.current;
    if (!canServeAd || !ins) return;
    // Already initialised (React StrictMode re-runs effects in development).
    if (ins.getAttribute('data-adsbygoogle-status')) return;
    try {
      (window.adsbygoogle = window.adsbygoogle || []).push({});
    } catch (err) {
      console.error('AdSense initialization error:', err);
    }
  }, [canServeAd, actualSlotId]);

  if (!ADS_CONFIG.enabled || !slot) return null;
  if (!canServeAd && !ADS_CONFIG.showPlaceholders) return null;

  return (
    <aside
      aria-label="Iklan"
      className={twMerge(clsx('ad-slot my-8 flex w-full flex-col items-center', className))}
    >
      <span className="mb-1 select-none self-start font-mono text-[11px] font-medium uppercase tracking-wider text-stone-500">
        Iklan
      </span>

      {canServeAd ? (
        <div className={clsx('w-full', slot.minHeight)}>
          <ins
            ref={insRef}
            className="adsbygoogle block w-full"
            style={{ display: 'block' }}
            data-ad-client={clientId}
            data-ad-slot={actualSlotId}
            data-ad-format={slot.format}
            data-full-width-responsive={slot.fullWidthResponsive ? 'true' : 'false'}
          />
        </div>
      ) : (
        // Development-only placeholder so layouts can be reviewed without live ads.
        <div
          className={clsx(
            'flex w-full flex-col items-center justify-center rounded-xl border border-dashed border-stone-300 bg-stone-50/60 p-2 text-center text-stone-500',
            slot.minHeight
          )}
        >
          <span className="font-mono text-[11px] font-medium uppercase tracking-wide text-stone-500">
            [ {slot.label} ]
          </span>
          <span className="mt-0.5 text-[11px]">
            {slot.dimensions.desktop} (Desktop) / {slot.dimensions.mobile} (Mobile)
          </span>
        </div>
      )}
    </aside>
  );
}
