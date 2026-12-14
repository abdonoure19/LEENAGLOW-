import 'server-only'
import { asc, count, eq, sql } from 'drizzle-orm'
import { z } from 'zod'
import { requireAdmin } from '@/lib/auth/guard'
import { AppError, ConflictError, NotFoundError } from '@/lib/errors'
import { getStorageDriver } from '@/lib/storage'
import { deleteMediaIfUnreferenced } from '@/lib/storage/references'
import {
  type BrandSaveInput,
  brandSaveSchema,
  type DeleteBrandInput,
  deleteBrandSchema,
  reorderIdsSchema,
} from '@/lib/validation/schemas'
import { getDb } from '../client'
import { brands, portfolioItems } from '../schema'

export type AdminBrandRow = {
  id: string
  name: string
  slug: string
  logoUrl: string | null
  description: string | null
  category: string | null
  displayOrder: number
  isActive: boolean
  createdAt: Date
  updatedAt: Date
  contentCount: number
}

const uuidSchema = z.uuid('Identifiant de marque invalide.')

/**
 * Liste toutes les marques (actives et inactives) avec le nombre de contenus associés.
 * Protégé côté serveur par `requireAdmin()`.
 */
export async function listAdminBrands(): Promise<AdminBrandRow[]> {
  await requireAdmin()
  const db = getDb()

  const rows = await db
    .select({
      id: brands.id,
      name: brands.name,
      slug: brands.slug,
      logoUrl: brands.logoUrl,
      description: brands.description,
      category: brands.category,
      displayOrder: brands.displayOrder,
      isActive: brands.isActive,
      createdAt: brands.createdAt,
      updatedAt: brands.updatedAt,
      contentCount: count(portfolioItems.id),
    })
    .from(brands)
    .leftJoin(portfolioItems, eq(portfolioItems.brandId, brands.id))
    .groupBy(brands.id)
    .orderBy(asc(brands.displayOrder), asc(brands.name))

  return rows.map((r) => ({ ...r, contentCount: Number(r.contentCount) }))
}

/**
 * Lit une marque par son UUID, avec le nombre de contenus associés.
 * Protégé côté serveur par `requireAdmin()`.
 */
export async function getAdminBrand(id: string): Promise<AdminBrandRow | null> {
  await requireAdmin()
  const validId = uuidSchema.parse(id)
  const db = getDb()

  const [row] = await db
    .select({
      id: brands.id,
      name: brands.name,
      slug: brands.slug,
      logoUrl: brands.logoUrl,
      description: brands.description,
      category: brands.category,
      displayOrder: brands.displayOrder,
      isActive: brands.isActive,
      createdAt: brands.createdAt,
      updatedAt: brands.updatedAt,
      contentCount: count(portfolioItems.id),
    })
    .from(brands)
    .leftJoin(portfolioItems, eq(portfolioItems.brandId, brands.id))
    .where(eq(brands.id, validId))
    .groupBy(brands.id)
    .limit(1)

  return row ? { ...row, contentCount: Number(row.contentCount) } : null
}

/**
 * Crée une nouvelle marque partenaire.
 * Protégé côté serveur par `requireAdmin()`.
 */
export async function createAdminBrand(input: BrandSaveInput): Promise<AdminBrandRow> {
  await requireAdmin()
  const parsed = brandSaveSchema.parse(input)
  const db = getDb()

  const [created] = await db
    .insert(brands)
    .values(parsed)
    .returning()

  if (!created) {
    throw new AppError('INTERNAL', 'Impossible de créer la marque.')
  }

  return { ...created, contentCount: 0 }
}

/**
 * Met à jour une marque existante. Nettoie l'ancien logo si remplacé/retiré et non référencé.
 * Protégé côté serveur par `requireAdmin()`.
 */
export async function updateAdminBrand(
  id: string,
  input: BrandSaveInput,
): Promise<{ brand: AdminBrandRow; previousSlug: string }> {
  await requireAdmin()
  const validId = uuidSchema.parse(id)
  const parsed = brandSaveSchema.parse(input)
  const db = getDb()

  const result = await db.transaction(async (tx) => {
    const [existing] = await tx
      .select({ id: brands.id, slug: brands.slug, logoUrl: brands.logoUrl })
      .from(brands)
      .where(eq(brands.id, validId))
      .limit(1)

    if (!existing) {
      throw new NotFoundError('Marque introuvable.')
    }

    const [updated] = await tx
      .update(brands)
      .set({ ...parsed, updatedAt: new Date() })
      .where(eq(brands.id, validId))
      .returning()

    if (!updated) {
      throw new NotFoundError('Marque introuvable.')
    }

    const [cnt] = await tx
      .select({ total: count() })
      .from(portfolioItems)
      .where(eq(portfolioItems.brandId, validId))

    return {
      brand: { ...updated, contentCount: Number(cnt?.total ?? 0) },
      previousSlug: existing.slug,
      previousLogoUrl: existing.logoUrl,
    }
  })

  if (result.previousLogoUrl && result.previousLogoUrl !== result.brand.logoUrl) {
    await deleteMediaIfUnreferenced(db, getStorageDriver(), result.previousLogoUrl).catch(() => undefined)
  }

  return { brand: result.brand, previousSlug: result.previousSlug }
}

/**
 * Active ou désactive une marque partenaire sans toucher à ses contenus.
 * Protégé côté serveur par `requireAdmin()`.
 */
export async function toggleAdminBrandActive(
  id: string,
  isActive: boolean,
): Promise<{ id: string; slug: string; isActive: boolean }> {
  await requireAdmin()
  const validId = uuidSchema.parse(id)
  const db = getDb()

  const [updated] = await db
    .update(brands)
    .set({ isActive, updatedAt: new Date() })
    .where(eq(brands.id, validId))
    .returning({ id: brands.id, slug: brands.slug, isActive: brands.isActive })

  if (!updated) {
    throw new NotFoundError('Marque introuvable.')
  }
  return updated
}

/**
 * Réordonne les marques dans une transaction unique (évite les conflits d'ordre).
 * Protégé côté serveur par `requireAdmin()`.
 */
export async function reorderAdminBrands(orderedIds: string[]): Promise<void> {
  await requireAdmin()
  const ids = reorderIdsSchema.parse(orderedIds)
  const db = getDb()

  await db.transaction(async (tx) => {
    const existingRows = await tx.select({ id: brands.id }).from(brands)
    const existingSet = new Set(existingRows.map((r) => r.id))
    for (const id of ids) {
      if (!existingSet.has(id)) {
        throw new NotFoundError('Une des marques à réordonner est introuvable.')
      }
    }

    const now = new Date()
    for (let i = 0; i < ids.length; i++) {
      const id = ids[i]!
      await tx
        .update(brands)
        .set({ displayOrder: i + 1, updatedAt: now })
        .where(eq(brands.id, id))
    }
  })
}

/**
 * Suppression guidée d'une marque :
 * - `deactivate` : désactive la marque (tout est conservé).
 * - `detach` : détache les contenus en brouillons généraux puis supprime la marque.
 * - `delete` : suppression directe (refusée par ON DELETE RESTRICT si des contenus sont liés) ;
 *   exige la saisie exacte du nom de la marque pour confirmer.
 * Protégé côté serveur par `requireAdmin()`.
 */
export async function deleteAdminBrand(
  input: DeleteBrandInput,
): Promise<{ mode: DeleteBrandInput['mode']; slug: string }> {
  await requireAdmin()
  const parsed = deleteBrandSchema.parse(input)
  const db = getDb()

  const [existing] = await db
    .select({
      id: brands.id,
      name: brands.name,
      slug: brands.slug,
      logoUrl: brands.logoUrl,
    })
    .from(brands)
    .where(eq(brands.id, parsed.id))
    .limit(1)

  if (!existing) {
    throw new NotFoundError('Marque introuvable.')
  }

  if (parsed.mode === 'deactivate') {
    await db
      .update(brands)
      .set({ isActive: false, updatedAt: new Date() })
      .where(eq(brands.id, existing.id))
    return { mode: 'deactivate', slug: existing.slug }
  }

  if (parsed.confirmName !== existing.name) {
    throw new AppError(
      'VALIDATION',
      `Saisissez exactement « ${existing.name} » pour confirmer la suppression.`,
    )
  }

  if (parsed.mode === 'detach') {
    await db.transaction(async (tx) => {
      await tx
        .update(portfolioItems)
        .set({ brandId: null, isPublished: false, updatedAt: new Date() })
        .where(eq(portfolioItems.brandId, existing.id))
      await tx.delete(brands).where(eq(brands.id, existing.id))
    })
  } else {
    // Respecte strictement ON DELETE RESTRICT : PostgreSQL lève 23001 si des contenus restent liés.
    try {
      await db.delete(brands).where(eq(brands.id, existing.id))
    } catch (error) {
      const code = [error, (error as { cause?: unknown }).cause]
        .map((e) => (e as { code?: string } | undefined)?.code)
        .find(Boolean)
      if (code === '23001' || code === '23503') {
        throw new ConflictError(
          'Impossible de supprimer cette marque tant que des contenus y sont associés. Désactivez-la ou détachez ses contenus.',
        )
      }
      throw error
    }
  }

  if (existing.logoUrl) {
    await deleteMediaIfUnreferenced(db, getStorageDriver(), existing.logoUrl).catch(() => undefined)
  }

  return { mode: parsed.mode, slug: existing.slug }
}

/** Utilitaire interne : prochain ordre d'affichage suggéré lors de la création. */
export async function getNextBrandDisplayOrder(): Promise<number> {
  await requireAdmin()
  const db = getDb()
  const [row] = await db
    .select({ maxOrder: sql<number>`coalesce(max(${brands.displayOrder}), 0)` })
    .from(brands)
  return Number(row?.maxOrder ?? 0) + 1
}
