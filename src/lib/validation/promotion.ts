import { z } from 'zod';

export const PROMO_MARKETPLACES = ['shopee', 'tokopedia', 'tiktok-shop', 'lazada', 'all'] as const;
export const PROMO_TYPES = ['campaign_banner', 'product_spotlight'] as const;

/** Only absolute http(s) URLs: blocks `javascript:`, `data:` and relative paths. */
const httpUrl = z
  .string()
  .trim()
  .url('URL tidak valid')
  .max(2048)
  .refine((value) => {
    try {
      const { protocol } = new URL(value);
      return protocol === 'https:' || protocol === 'http:';
    } catch {
      return false;
    }
  }, 'URL harus diawali http:// atau https://');

/** Accepts numbers or numeric strings; empty string / null become null. */
const optionalRupiah = z.preprocess(
  (v) => (v === '' || v === null ? null : typeof v === 'string' ? Number(v) : v),
  z.number().int().positive().max(1_000_000_000).nullable()
);

const optionalText = (max: number) =>
  z.preprocess(
    (v) => (typeof v === 'string' && v.trim() === '' ? null : v),
    z.string().trim().max(max).nullable()
  );

const optionalDate = z.preprocess(
  (v) => (v === '' || v === null ? null : v),
  z.coerce.date().nullable()
);

/**
 * Field validators WITHOUT defaults. Defaults are applied only on create: in zod 4,
 * `.partial()` still fills `.default()` values, which would make a partial update
 * (e.g. toggling isActive) silently overwrite badge, ctaText, sortOrder, etc.
 */
const promotionFields = {
  title: z.string().trim().min(1, 'Judul wajib diisi').max(200),
  subtitle: optionalText(300),
  badge: z.string().trim().min(1).max(40),
  marketplace: z.enum(PROMO_MARKETPLACES),
  type: z.enum(PROMO_TYPES),
  imageUrl: httpUrl,
  originalPrice: optionalRupiah,
  dealPrice: optionalRupiah,
  discountPercent: z.preprocess(
    (v) => (v === '' || v === null ? null : typeof v === 'string' ? Number(v) : v),
    z.number().int().min(0).max(100).nullable()
  ),
  targetUrl: httpUrl,
  ctaText: z.string().trim().min(1).max(40),
  sortOrder: z.coerce.number().int().min(-10_000).max(10_000),
  isActive: z.boolean(),
  startDate: optionalDate,
  endDate: optionalDate,
};

export const PromotionCreateSchema = z.strictObject({
  ...promotionFields,
  subtitle: promotionFields.subtitle.optional(),
  badge: promotionFields.badge.default('Diskon Kilat'),
  type: promotionFields.type.default('product_spotlight'),
  originalPrice: promotionFields.originalPrice.optional(),
  dealPrice: promotionFields.dealPrice.optional(),
  discountPercent: promotionFields.discountPercent.optional(),
  ctaText: promotionFields.ctaText.default('Cek Promo'),
  sortOrder: promotionFields.sortOrder.default(0),
  isActive: promotionFields.isActive.default(true),
  startDate: promotionFields.startDate.optional(),
  endDate: promotionFields.endDate.optional(),
});

export const PromotionUpdateSchema = z
  .strictObject(promotionFields)
  .partial()
  .extend({ id: z.coerce.number().int().positive() });

export type PromotionCreateInput = z.infer<typeof PromotionCreateSchema>;
export type PromotionUpdateInput = z.infer<typeof PromotionUpdateSchema>;

/** Derives the discount percentage from the two prices when it was not given explicitly. */
export function deriveDiscountPercent(
  originalPrice: number | null | undefined,
  dealPrice: number | null | undefined
): number | null {
  if (!originalPrice || !dealPrice || originalPrice <= dealPrice) return null;
  return Math.round(((originalPrice - dealPrice) / originalPrice) * 100);
}

export function formatZodError(error: z.ZodError): string {
  const issue = error.issues[0];
  if (!issue) return 'Data tidak valid';
  const field = issue.path.join('.');
  return field ? `${field}: ${issue.message}` : issue.message;
}
