import { and, asc, count, desc, eq, isNull, or } from 'drizzle-orm'
import type { Category, ContentType, Platform } from '@/lib/domain'
import type { Database } from '../client'
import { brands, portfolioItems, settings, statistics } from '../schema'

/*
 * Requêtes publiques, indépendantes du cache (testables directement).
 * Règle (cahier §9) : uniquement des données actives et publiées, avec
 * seulement les colonnes utiles à l'affichage.
 */

export type PublicStatistics = {
  instagramFollowers: number
  instagramFollowing: number | null
  tiktokFollowers: number
  tiktokLikes: number
  mostViewedVideo: number
  updatedAt: Date
}

export async function selectStatistics(db: Database): Promise<PublicStatistics | null> {
  const [row] = await db
    .select({
      instagramFollowers: statistics.instagramFollowers,
      instagramFollowing: statistics.instagramFollowing,
      tiktokFollowers: statistics.tiktokFollowers,
      tiktokLikes: statistics.tiktokLikes,
      mostViewedVideo: statistics.mostViewedVideo,
      updatedAt: statistics.updatedAt,
    })
    .from(statistics)
    .where(eq(statistics.id, 1))
  return row ?? null
}

export type PublicBrand = {
  name: string
  slug: string
  logoUrl: string | null
  description: string | null
  category: string | null
}

export async function selectActiveBrands(db: Database): Promise<PublicBrand[]> {
  return db
    .select({
      name: brands.name,
      slug: brands.slug,
      logoUrl: brands.logoUrl,
      description: brands.description,
      category: brands.category,
    })
    .from(brands)
    .where(eq(brands.isActive, true))
    .orderBy(asc(brands.displayOrder), asc(brands.name))
}

export type PublicSettings = {
  contactEmail: string
  contactPhone: string
  whatsappNumber: string
  instagramUrl: string
  instagramHandle: string
  tiktokUrl: string
  tiktokHandle: string
  heroTagline: string | null
  availabilityLabel: string | null
}

export async function selectSettings(db: Database): Promise<PublicSettings | null> {
  const [row] = await db
    .select({
      contactEmail: settings.contactEmail,
      contactPhone: settings.contactPhone,
      whatsappNumber: settings.whatsappNumber,
      instagramUrl: settings.instagramUrl,
      instagramHandle: settings.instagramHandle,
      tiktokUrl: settings.tiktokUrl,
      tiktokHandle: settings.tiktokHandle,
      heroTagline: settings.heroTagline,
      availabilityLabel: settings.availabilityLabel,
    })
    .from(settings)
    .where(eq(settings.id, 1))
  return row ?? null
}

export type PublicPortfolioItem = {
  id: string
  title: string
  description: string | null
  contentType: ContentType
  platform: Platform
  externalUrl: string | null
  thumbnailUrl: string | null
  category: Category
  publicationDate: string | null
  brand: { name: string; slug: string } | null
}

const itemColumns = {
  id: portfolioItems.id,
  title: portfolioItems.title,
  description: portfolioItems.description,
  contentType: portfolioItems.contentType,
  platform: portfolioItems.platform,
  externalUrl: portfolioItems.externalUrl,
  thumbnailUrl: portfolioItems.thumbnailUrl,
  category: portfolioItems.category,
  publicationDate: portfolioItems.publicationDate,
}

const itemOrder = [asc(portfolioItems.displayOrder), desc(portfolioItems.publicationDate), asc(portfolioItems.title)]

/**
 * Portfolio général : contenus publiés, cochés « portfolio général »,
 * dont la marque est active (ou contenu général sans marque).
 * Un contenu d'une marque désactivée n'apparaît jamais publiquement.
 */
export async function selectGeneralPortfolio(db: Database): Promise<PublicPortfolioItem[]> {
  const rows = await db
    .select({ ...itemColumns, brandName: brands.name, brandSlug: brands.slug })
    .from(portfolioItems)
    .leftJoin(brands, eq(portfolioItems.brandId, brands.id))
    .where(
      and(
        eq(portfolioItems.isPublished, true),
        eq(portfolioItems.showInGeneralPortfolio, true),
        or(isNull(portfolioItems.brandId), eq(brands.isActive, true)),
      ),
    )
    .orderBy(...itemOrder)
  return rows.map(({ brandName, brandSlug, ...item }) => ({
    ...item,
    brand: brandName && brandSlug ? { name: brandName, slug: brandSlug } : null,
  }))
}

/* ── Pages de collaboration (cahier §6) ─────────────────────────── */

export type PublicBrandSummary = PublicBrand & { contentCount: number }

/**
 * Marques actives avec le nombre de contenus publiés (tous, y compris
 * ceux réservés à la page de la marque). Ordre défini par Leena.
 */
export async function selectBrandSummaries(db: Database): Promise<PublicBrandSummary[]> {
  const rows = await db
    .select({
      name: brands.name,
      slug: brands.slug,
      logoUrl: brands.logoUrl,
      description: brands.description,
      category: brands.category,
      contentCount: count(portfolioItems.id),
    })
    .from(brands)
    .leftJoin(portfolioItems, and(eq(portfolioItems.brandId, brands.id), eq(portfolioItems.isPublished, true)))
    .where(eq(brands.isActive, true))
    .groupBy(brands.id)
    .orderBy(asc(brands.displayOrder), asc(brands.name))
  return rows.map((r) => ({ ...r, contentCount: Number(r.contentCount) }))
}

export type PublicBrandPage = {
  brand: PublicBrand
  items: PublicPortfolioItem[]
}

/**
 * Page d'une marque : null si le slug est inconnu ou la marque inactive
 * (la page renvoie alors 404). Seuls les contenus publiés sont lus,
 * qu'ils figurent ou non dans le portfolio général.
 */
export async function selectBrandPage(db: Database, slug: string): Promise<PublicBrandPage | null> {
  const [brand] = await db
    .select({
      id: brands.id,
      name: brands.name,
      slug: brands.slug,
      logoUrl: brands.logoUrl,
      description: brands.description,
      category: brands.category,
    })
    .from(brands)
    .where(and(eq(brands.slug, slug), eq(brands.isActive, true)))
  if (!brand) return null
  const { id, ...publicBrand } = brand
  const rows = await db
    .select(itemColumns)
    .from(portfolioItems)
    .where(and(eq(portfolioItems.brandId, id), eq(portfolioItems.isPublished, true)))
    .orderBy(...itemOrder)
  const ref = { name: publicBrand.name, slug: publicBrand.slug }
  return { brand: publicBrand, items: rows.map((item) => ({ ...item, brand: ref })) }
}
