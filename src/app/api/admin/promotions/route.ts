import { NextResponse } from 'next/server';
import { db, recordAdminAudit } from '@/db';
import { promotions } from '@/db/schema';
import { eq, asc, desc } from 'drizzle-orm';
import { checkAdminAuth } from '@/lib/security/adminAuth';
import {
  PromotionCreateSchema,
  PromotionUpdateSchema,
  deriveDiscountPercent,
  formatZodError,
} from '@/lib/validation/promotion';
import { logger } from '@/lib/observability/logger';
import { getClientIp } from '@/lib/security/clientIp';

export const dynamic = 'force-dynamic';

const NO_STORE = { 'Cache-Control': 'no-store' };

function jsonError(error: string, status: number) {
  return NextResponse.json({ success: false, error }, { status, headers: NO_STORE });
}

/**
 * Shared guard for every admin handler: auth first, then DB availability.
 * Returns an error response, or null when the request may proceed.
 */
function guard(request: Request): NextResponse | null {
  const auth = checkAdminAuth(request);
  if (auth === 'not_configured') {
    logger.error('admin.not_configured', undefined, {
      hint: 'ADMIN_SECRET_KEY is missing or shorter than 16 chars; admin API disabled.',
    });
    return jsonError('Admin API belum dikonfigurasi di server', 503);
  }
  if (auth === 'unauthorized') {
    return jsonError('Unauthorized: sesi admin tidak valid atau sudah berakhir', 401);
  }
  if (auth === 'csrf_rejected') {
    return jsonError('Permintaan ditolak: asal (origin) tidak sah', 403);
  }
  if (!db) {
    return jsonError('Koneksi database tidak tersedia', 503);
  }
  return null;
}

async function readJson(request: Request): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    return undefined;
  }
}

// GET /api/admin/promotions - List all promotions
export async function GET(request: Request) {
  const denied = guard(request);
  if (denied) return denied;

  try {
    const list = await db!
      .select()
      .from(promotions)
      .orderBy(asc(promotions.sortOrder), desc(promotions.createdAt));

    return NextResponse.json({ success: true, promotions: list }, { headers: NO_STORE });
  } catch (error) {
    logger.error('admin.promotions_list_failed', error);
    return jsonError('Gagal mengambil data promosi', 500);
  }
}

// POST /api/admin/promotions - Create a new promotion
export async function POST(request: Request) {
  const denied = guard(request);
  if (denied) return denied;

  const parsed = PromotionCreateSchema.safeParse(await readJson(request));
  if (!parsed.success) {
    return jsonError(formatZodError(parsed.error), 400);
  }

  const input = parsed.data;
  const discountPercent =
    input.discountPercent ?? deriveDiscountPercent(input.originalPrice, input.dealPrice);

  try {
    const [inserted] = await db!
      .insert(promotions)
      .values({
        ...input,
        subtitle: input.subtitle ?? null,
        originalPrice: input.originalPrice ?? null,
        dealPrice: input.dealPrice ?? null,
        discountPercent,
        startDate: input.startDate ?? null,
        endDate: input.endDate ?? null,
      })
      .returning();

    await recordAdminAudit({
      action: 'create',
      promotionId: inserted?.id,
      details: { title: input.title, marketplace: input.marketplace, targetUrl: input.targetUrl },
      clientIp: getClientIp(request.headers),
    });

    return NextResponse.json(
      { success: true, message: 'Promosi berhasil ditambahkan', promotion: inserted },
      { status: 201, headers: NO_STORE }
    );
  } catch (error) {
    logger.error('admin.promotion_create_failed', error);
    return jsonError('Gagal menyimpan promosi baru', 500);
  }
}

// PUT /api/admin/promotions - Update an existing promotion
export async function PUT(request: Request) {
  const denied = guard(request);
  if (denied) return denied;

  const parsed = PromotionUpdateSchema.safeParse(await readJson(request));
  if (!parsed.success) {
    return jsonError(formatZodError(parsed.error), 400);
  }

  const { id, ...changes } = parsed.data;

  // Keep the stored discount consistent when both prices are sent without an explicit percent
  // (the admin form always sends both; a status toggle sends neither and leaves it untouched).
  if (
    changes.discountPercent === undefined &&
    changes.originalPrice !== undefined &&
    changes.dealPrice !== undefined
  ) {
    changes.discountPercent = deriveDiscountPercent(changes.originalPrice, changes.dealPrice);
  }

  try {
    const [updated] = await db!
      .update(promotions)
      .set({ ...changes, updatedAt: new Date() })
      .where(eq(promotions.id, id))
      .returning();

    if (!updated) {
      return jsonError('Promosi tidak ditemukan', 404);
    }

    await recordAdminAudit({
      action: 'update',
      promotionId: id,
      details: { changedFields: Object.keys(changes) },
      clientIp: getClientIp(request.headers),
    });

    return NextResponse.json(
      { success: true, message: 'Promosi berhasil diperbarui', promotion: updated },
      { headers: NO_STORE }
    );
  } catch (error) {
    logger.error('admin.promotion_update_failed', error, { id });
    return jsonError('Gagal memperbarui promosi', 500);
  }
}

// DELETE /api/admin/promotions?id=123 - Delete a promotion
export async function DELETE(request: Request) {
  const denied = guard(request);
  if (denied) return denied;

  const id = Number(new URL(request.url).searchParams.get('id'));
  if (!Number.isInteger(id) || id <= 0) {
    return jsonError('Parameter id wajib berupa angka positif', 400);
  }

  try {
    const [deleted] = await db!.delete(promotions).where(eq(promotions.id, id)).returning();

    if (!deleted) {
      return jsonError('Promosi tidak ditemukan', 404);
    }

    await recordAdminAudit({
      action: 'delete',
      promotionId: id,
      details: { title: deleted.title },
      clientIp: getClientIp(request.headers),
    });

    return NextResponse.json(
      { success: true, message: 'Promosi berhasil dihapus', deletedId: id },
      { headers: NO_STORE }
    );
  } catch (error) {
    logger.error('admin.promotion_delete_failed', error, { id });
    return jsonError('Gagal menghapus promosi', 500);
  }
}
