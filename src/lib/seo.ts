import type { Metadata } from 'next'
import { SITE_NAME } from './site'

/** Image de partage par défaut (1200×630), reprise du prototype. */
export const DEFAULT_OG_IMAGE = { url: '/og-image.png', width: 1200, height: 630, alt: SITE_NAME }

type PageMeta = {
  title: string
  description: string
  path: string
  /** Laisser vide si la route fournit son image via opengraph-image.tsx. */
  images?: NonNullable<Metadata['openGraph']>['images'] | null
}

/**
 * Métadonnées complètes d'une page publique. Next fusionne openGraph de
 * façon superficielle : on redéclare donc chaque champ (site, langue, URL).
 * Tout est rendu côté serveur dans le <head> : les robots de partage
 * (WhatsApp, Facebook, X, LinkedIn) n'exécutent pas de JavaScript.
 */
export function pageMetadata({ title, description, path, images = [DEFAULT_OG_IMAGE] }: PageMeta): Metadata {
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: {
      type: 'website',
      locale: 'fr_FR',
      siteName: SITE_NAME,
      title: `${title} · ${SITE_NAME}`,
      description,
      url: path,
      ...(images ? { images } : {}),
    },
    twitter: {
      card: 'summary_large_image',
      title: `${title} · ${SITE_NAME}`,
      description,
    },
  }
}
