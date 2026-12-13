import 'server-only'
import { logger } from '@/lib/logger'

/**
 * Lecture publique tolérante aux pannes : si la base est indisponible et
 * qu'aucune version en cache n'existe, la section concernée affiche son
 * état de repli au lieu de faire échouer toute la page.
 * Pendant le build, l'erreur est relancée : on ne publie jamais une page
 * générée sans ses données.
 */
export async function readOr<T>(label: string, read: () => Promise<T>, fallback: T): Promise<T> {
  try {
    return await read()
  } catch (error) {
    if (process.env.NEXT_PHASE === 'phase-production-build') throw error
    logger.error(`Lecture publique impossible : ${label}`, error)
    return fallback
  }
}
