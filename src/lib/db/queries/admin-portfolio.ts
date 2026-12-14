import 'server-only'
import { asc, desc, eq, inArray, sql } from 'drizzle-orm'
import { z } from 'zod'
import { requireAdmin } from '@/lib/auth/guard'
import type { Category, ContentType, Platform } from '@/lib/domain'
import { AppError, NotFoundError } from '@/lib/errors'
import { getStorageDriver } from '@/lib/storage'
import { deleteMediaIfUnreferenced } from '@/lib/storage/references'
import {
  type PortfolioItemSaveInput,
  portfolioItemSaveSchema,
  reorderIdsSchema,
} from '@/lib/validation/schemas'
import { getDb } from '../client'
import { brands, portfolioItems } from '../schema'

export type AdminPortfolioItemRow = {
  id: string
  brandId: string | null
  brandName: string | null
  brandSlug: string | null
  brandIsActive: boolean | null
  title: string
  description: string | null
  contentType: ContentType
  platform: Platform
  externalUrl: string | null
  thumbnailUrl: string | null
  category: Category
  publicationDate: string | null
  displayOrder: number
  isPublished: boolean
  showInGeneralPortfolio: boolean
  createdAt: Date
  updatedAt: Date
}

export type AdminBrandOption = {
  id: string
  name: string
  slug: string
  isActive: boolean
}

const uuidSchema = z.uuid('Identifiant de contenu invalide.')

async function ensureBrandExists(brandId: string | null) {
  if (!brandId) return
  const db = getDb()
  const [found] = await db.select({ id: brands.id }).from(brands).where(eq(brands.id, brandId)).limit(1)
  if (!found) {
    throw new NotFoundError('La marque associée est introuvable.')
  }
}

/**
 * Liste tous les contenus du portfolio (brouillons et publiés) et les marques disponibles.
 * Protégé côté serveur par `requireAdmin()`.
 */
export async function listAdminPortfolio(): Promise<{
  items: AdminPortfolioItemRow[]
  brands: AdminBrandOption[]
}> {
  await requireAdmin()
  const db = getDb()

  const [itemRows, brandRows] = await Promise.all([
    db
      .select({
        id: portfolioItems.id,
        brandId: portfolioItems.brandId,
        brandName: brands.name,
        brandSlug: brands.slug,
        brandIsActive: brands.isActive,
        title: portfolioItems.title,
        description: portfolioItems.description,
        contentType: portfolioItems.contentType,
        platform: portfolioItems.platform,
        externalUrl: portfolioItems.externalUrl,
        thumbnailUrl: portfolioItems.thumbnailUrl,
        category: portfolioItems.category,
        publicationDate: portfolioItems.publicationDate,
        displayOrder: portfolioItems.displayOrder,
        isPublished: portfolioItems.isPublished,
        showInGeneralPortfolio: portfolioItems.showInGeneralPortfolio,
        createdAt: portfolioItems.createdAt,
        updatedAt: portfolioItems.updatedAt,
      })
      .from(portfolioItems)
      .leftJoin(brands, eq(portfolioItems.brandId, brands.id))
      .orderBy(asc(portfolioItems.displayOrder), desc(portfolioItems.createdAt), asc(portfolioItems.title)),
    db
      .select({
        id: brands.id,
        name: brands.name,
        slug: brands.slug,
        isActive: brands.isActive,
      })
      .from(brands)
      .orderBy(asc(brands.displayOrder), asc(brands.name)),
  ])

  return { items: itemRows, brands: brandRows }
}

/**
 * Lit un contenu par son UUID.
 * Protégé côté serveur par `requireAdmin()`.
 */
export async function getAdminPortfolioItem(id: string): Promise<AdminPortfolioItemRow | null> {
  await requireAdmin()
  const validId = uuidSchema.parse(id)
  const db = getDb()

  const [row] = await db
    .select({
      id: portfolioItems.id,
      brandId: portfolioItems.brandId,
      brandName: brands.name,
      brandSlug: brands.slug,
      brandIsActive: brands.isActive,
      title: portfolioItems.title,
      description: portfolioItems.description,
      contentType: portfolioItems.contentType,
      platform: portfolioItems.platform,
      externalUrl: portfolioItems.externalUrl,
      thumbnailUrl: portfolioItems.thumbnailUrl,
      category: portfolioItems.category,
      publicationDate: portfolioItems.publicationDate,
      displayOrder: portfolioItems.displayOrder,
      isPublished: portfolioItems.isPublished,
      showInGeneralPortfolio: portfolioItems.showInGeneralPortfolio,
      createdAt: portfolioItems.createdAt,
      updatedAt: portfolioItems.updatedAt,
    })
    .from(portfolioItems)
    .leftJoin(brands, eq(portfolioItems.brandId, brands.id))
    .where(eq(portfolioItems.id, validId))
    .limit(1)

  return row ?? null
}

/**
 * Crée une réalisation dans `portfolio_items`.
 * Protégé côté serveur par `requireAdmin()`.
 */
export async function createAdminPortfolioItem(input: PortfolioItemSaveInput): Promise<AdminPortfolioItemRow> {
  await requireAdmin()
  const parsed = portfolioItemSaveSchema.parse(input)
  await ensureBrandExists(parsed.brandId)
  const db = getDb()

  const [created] = await db.insert(portfolioItems).values(parsed).returning()
  if (!created) {
    throw new AppError('INTERNAL', 'Impossible de créer ce contenu.')
  }

  const full = await getAdminPortfolioItem(created.id)
  if (!full) {
    throw new AppError('INTERNAL', 'Impossible de relire le contenu créé.')
  }
  return full
}

/**
 * Met à jour un contenu existant. Nettoie l'ancienne miniature après succès de la
 * transaction si elle n'est plus référencée par aucune marque ni aucun contenu.
 * Protégé côté serveur par `requireAdmin()`.
 */
export async function updateAdminPortfolioItem(
  id: string,
  input: PortfolioItemSaveInput,
): Promise<{ item: AdminPortfolioItemRow; previousBrandId: string | null }> {
  await requireAdmin()
  const validId = uuidSchema.parse(id)
  const parsed = portfolioItemSaveSchema.parse(input)
  await ensureBrandExists(parsed.brandId)
  const db = getDb()

  const result = await db.transaction(async (tx) => {
    const [existing] = await tx
      .select({
        id: portfolioItems.id,
        brandId: portfolioItems.brandId,
        thumbnailUrl: portfolioItems.thumbnailUrl,
      })
      .from(portfolioItems)
      .where(eq(portfolioItems.id, validId))
      .limit(1)

    if (!existing) {
      throw new NotFoundError('Contenu introuvable.')
    }

    const [updated] = await tx
      .update(portfolioItems)
      .set({ ...parsed, updatedAt: new Date() })
      .where(eq(portfolioItems.id, validId))
      .returning()

    if (!updated) {
      throw new NotFoundError('Contenu introuvable.')
    }

    return {
      updatedId: updated.id,
      previousBrandId: existing.brandId,
      previousThumbnailUrl: existing.thumbnailUrl,
      newThumbnailUrl: updated.thumbnailUrl,
    }
  })

  if (result.previousThumbnailUrl && result.previousThumbnailUrl !== result.newThumbnailUrl) {
    await deleteMediaIfUnreferenced(db, getStorageDriver(), result.previousThumbnailUrl).catch(() => undefined)
  }

  const item = await getAdminPortfolioItem(result.updatedId)
  if (!item) {
    throw new NotFoundError('Contenu introuvable.')
  }
  return { item, previousBrandId: result.previousBrandId }
}

/**
 * Publie ou dépublie un contenu existant en respectant les règles de publication.
 * Protégé côté serveur par `requireAdmin()`.
 */
export async function setPortfolioItemPublished(
  id: string,
  isPublished: boolean,
): Promise<{ id: string; brandId: string | null; isPublished: boolean }> {
  await requireAdmin()
  const validId = uuidSchema.parse(id)
  const db = getDb()

  const [existing] = await db
    .select({
      id: portfolioItems.id,
      brandId: portfolioItems.brandId,
      contentType: portfolioItems.contentType,
      externalUrl: portfolioItems.externalUrl,
    })
    .from(portfolioItems)
    .where(eq(portfolioItems.id, validId))
    .limit(1)

  if (!existing) {
    throw new NotFoundError('Contenu introuvable.')
  }

  if (isPublished && !existing.externalUrl && existing.contentType !== 'ugc_photo') {
    throw new AppError('VALIDATION', 'Ajoutez le lien de la publication avant de publier.')
  }

  const [updated] = await db
    .update(portfolioItems)
    .set({ isPublished, updatedAt: new Date() })
    .where(eq(portfolioItems.id, validId))
    .returning({
      id: portfolioItems.id,
      brandId: portfolioItems.brandId,
      isPublished: portfolioItems.isPublished,
    })

  if (!updated) {
    throw new NotFoundError('Contenu introuvable.')
  }
  return updated
}

/**
 * Réordonne les contenus dans une transaction unique.
 * Protégé côté serveur par `requireAdmin()`.
 */
export async function reorderAdminPortfolioItems(orderedIds: string[]): Promise<void> {
  await requireAdmin()
  const ids = reorderIdsSchema.parse(orderedIds)
  const db = getDb()

  await db.transaction(async (tx) => {
    const existingRows = await tx
      .select({ id: portfolioItems.id })
      .from(portfolioItems)
      .where(inArray(portfolioItems.id, ids))
    const existingSet = new Set(existingRows.map((r) => r.id))
    for (const id of ids) {
      if (!existingSet.has(id)) {
        throw new NotFoundError('Un des contenus à réordonner est introuvable.')
      }
    }

    const now = new Date()
    for (let i = 0; i < ids.length; i++) {
      const id = ids[i]!
      await tx
        .update(portfolioItems)
        .set({ displayOrder: i + 1, updatedAt: now })
        .where(eq(portfolioItems.id, id))
    }
  })
}

/**
 * Supprime un contenu et nettoie sa miniature si elle n'est plus référencée.
 * Protégé côté serveur par `requireAdmin()`.
 */
export async function deleteAdminPortfolioItem(
  id: string,
): Promise<{ id: string; brandId: string | null }> {
  await requireAdmin()
  const validId = uuidSchema.parse(id)
  const db = getDb()

  const [deleted] = await db
    .delete(portfolioItems)
    .where(eq(portfolioItems.id, validId))
    .returning({
      id: portfolioItems.id,
      brandId: portfolioItems.brandId,
      thumbnailUrl: portfolioItems.thumbnailUrl,
    })

  if (!deleted) {
    throw new NotFoundError('Contenu introuvable.')
  }

  if (deleted.thumbnailUrl) {
    await deleteMediaIfUnreferenced(db, getStorageDriver(), deleted.thumbnailUrl).catch(() => undefined)
  }

  return { id: deleted.id, brandId: deleted.brandId }
}

/** Utilitaire : résout les slugs de marques à invalider pour une liste d'IDs. */
export async function getBrandSlugsByIds(brandIds: Array<string | null | undefined>): Promise<string[]> {
  await requireAdmin()
  const ids = Array.from(new Set(brandIds.filter((id): id is string => Boolean(id))))
  if (ids.length === 0) return []
  const db = getDb()
  const rows = await db.select({ slug: brands.slug }).from(brands).where(inArray(brands.id, ids))
  return rows.map((r) => r.slug)
}

export async function getNextPortfolioDisplayOrder(): Promise<number> {
  await requireAdmin()
  const db = getDb()
  const [row] = await db
    .select({ maxOrder: sql<number>`coalesce(max(${portfolioItems.displayOrder}), 0)` })
    .from(portfolioItems)
  return Number(row?.maxOrder ?? 0) + 1
}
