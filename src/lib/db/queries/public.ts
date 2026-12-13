import 'server-only'
import { asc, eq } from 'drizzle-orm'
import { cacheLife, cacheTag } from 'next/cache'
import { CACHE_TAGS } from '@/lib/cache-tags'
import { getDb } from '../client'
import { brands, settings, statistics } from '../schema'

/*
 * Lectures publiques. Règle (cahier §9) : uniquement des données actives
 * et publiées, avec seulement les colonnes utiles à l'affichage.
 * Mise en cache par étiquette ; filet de sécurité : revalidation horaire.
 */

export type PublicStatistics = {
  instagramFollowers: number
  instagramFollowing: number | null
  tiktokFollowers: number
  tiktokLikes: number
  mostViewedVideo: number
  updatedAt: Date
}

export async function getPublicStatistics(): Promise<PublicStatistics | null> {
  'use cache'
  cacheTag(CACHE_TAGS.statistics)
  cacheLife('hours')
  const [row] = await getDb()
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

export async function getActiveBrands(): Promise<PublicBrand[]> {
  'use cache'
  cacheTag(CACHE_TAGS.brands)
  cacheLife('hours')
  return getDb()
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

export type PublicSettings = Omit<typeof settings.$inferSelect, 'id' | 'updatedAt'>

export async function getPublicSettings(): Promise<PublicSettings | null> {
  'use cache'
  cacheTag(CACHE_TAGS.settings)
  cacheLife('hours')
  const [row] = await getDb()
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
