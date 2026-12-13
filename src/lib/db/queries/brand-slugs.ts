import { eq } from 'drizzle-orm'
import { logger } from '@/lib/logger'
import { isValidSlug } from '@/lib/slug'
import { getDb } from '../client'
import { brands } from '../schema'

/*
 * Liste des slugs de marques actives, pour le proxy (réponse 404 avant le
 * début du streaming). Lecture légère (une colonne), gardée 60 s en
 * mémoire par instance. En cas d'erreur de base : « inconnu » (null), le
 * proxy laisse passer et la page applique elle-même notFound().
 */
const TTL_MS = 60_000
let cache: { slugs: Set<string>; expires: number } | null = null

export async function isActiveBrandSlug(slug: string): Promise<boolean | null> {
  if (!isValidSlug(slug)) return false
  try {
    if (!cache || cache.expires < Date.now()) {
      const rows = await getDb().select({ slug: brands.slug }).from(brands).where(eq(brands.isActive, true))
      cache = { slugs: new Set(rows.map((r) => r.slug)), expires: Date.now() + TTL_MS }
    }
    return cache.slugs.has(slug)
  } catch (error) {
    logger.error('Vérification du slug de marque', error)
    return null
  }
}

/** Pour les tests. */
export function resetBrandSlugCache() {
  cache = null
}
