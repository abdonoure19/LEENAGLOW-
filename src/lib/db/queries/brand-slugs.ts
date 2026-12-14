import { and, eq } from 'drizzle-orm'
import { logger } from '@/lib/logger'
import { isValidSlug } from '@/lib/slug'
import { getDb } from '../client'
import { brands } from '../schema'

/*
 * Vérification légère du slug de marque active pour le proxy (réponse 404 avant
 * le début du streaming). Requête indexée d'une seule ligne sur l'index unique
 * `brands.slug`, afin d'éviter toute désynchronisation multi-instances après
 * création, activation ou désactivation d'une marque en Phase 5.
 * En cas d'erreur de base : « inconnu » (null), le proxy laisse passer et la
 * page applique elle-même notFound().
 */
export async function isActiveBrandSlug(slug: string): Promise<boolean | null> {
  if (!isValidSlug(slug)) return false
  try {
    const [row] = await getDb()
      .select({ slug: brands.slug })
      .from(brands)
      .where(and(eq(brands.slug, slug), eq(brands.isActive, true)))
      .limit(1)
    return Boolean(row)
  } catch (error) {
    logger.error('Vérification du slug de marque', error)
    return null
  }
}

/** Conservé pour compatibilité d'appel ; la lecture directe est déjà cohérente multi-instances. */
export function invalidateBrandSlugCache(): void {
  // Plus de cache mémoire local à invalider.
}
