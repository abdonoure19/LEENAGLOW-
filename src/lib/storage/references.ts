import { count, eq } from 'drizzle-orm'
import type { Database } from '@/lib/db/client'
import { brands, portfolioItems } from '@/lib/db/schema'
import type { StorageDriver } from './types'

export type DeleteMediaResult =
  | { deleted: true }
  | { deleted: false; reason: 'external_or_invalid' | 'still_referenced' }

/**
 * Supprime un fichier média uniquement s'il appartient au stockage configuré
 * ET n'est plus référencé par aucune marque ni aucun contenu en base.
 */
export async function deleteMediaIfUnreferenced(
  db: Database,
  driver: StorageDriver,
  url: string | null | undefined,
): Promise<DeleteMediaResult> {
  if (!url) return { deleted: false, reason: 'external_or_invalid' }
  const key = driver.keyFromUrl(url)
  if (!key) return { deleted: false, reason: 'external_or_invalid' }

  const [[brandRefs], [itemRefs]] = await Promise.all([
    db.select({ total: count() }).from(brands).where(eq(brands.logoUrl, url)),
    db.select({ total: count() }).from(portfolioItems).where(eq(portfolioItems.thumbnailUrl, url)),
  ])

  if ((brandRefs?.total ?? 0) > 0 || (itemRefs?.total ?? 0) > 0) {
    return { deleted: false, reason: 'still_referenced' }
  }

  await driver.delete(key)
  return { deleted: true }
}
