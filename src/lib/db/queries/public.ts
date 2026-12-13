import 'server-only'
import { cacheLife, cacheTag } from 'next/cache'
import { CACHE_TAGS } from '@/lib/cache-tags'
import { getDb } from '../client'
import {
  selectActiveBrands,
  selectGeneralPortfolio,
  selectSettings,
  selectStatistics,
  type PublicBrand,
  type PublicPortfolioItem,
  type PublicSettings,
  type PublicStatistics,
} from './public-data'

export type { PublicBrand, PublicPortfolioItem, PublicSettings, PublicStatistics }

/*
 * Lectures publiques mises en cache par étiquette. Chaque modification du
 * dashboard invalidera l'étiquette concernée ; filet de sécurité : 1 h.
 * Si la base est indisponible, la dernière version valide reste servie.
 */

export async function getPublicStatistics(): Promise<PublicStatistics | null> {
  'use cache'
  cacheTag(CACHE_TAGS.statistics)
  cacheLife('hours')
  return selectStatistics(getDb())
}

export async function getActiveBrands(): Promise<PublicBrand[]> {
  'use cache'
  cacheTag(CACHE_TAGS.brands)
  cacheLife('hours')
  return selectActiveBrands(getDb())
}

export async function getPublicSettings(): Promise<PublicSettings | null> {
  'use cache'
  cacheTag(CACHE_TAGS.settings)
  cacheLife('hours')
  return selectSettings(getDb())
}

export async function getGeneralPortfolio(): Promise<PublicPortfolioItem[]> {
  'use cache'
  cacheTag(CACHE_TAGS.portfolio, CACHE_TAGS.brands)
  cacheLife('hours')
  return selectGeneralPortfolio(getDb())
}
