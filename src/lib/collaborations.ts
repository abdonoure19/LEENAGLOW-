import type { ContentType } from './domain'

/*
 * Logique des pages de collaboration (cahier §6), sans dépendance au
 * serveur : regroupement des contenus, textes de partage, navigation.
 */

export const COLLABORATIONS_PATH = '/collaborations'
export const brandPath = (slug: string) => `${COLLABORATIONS_PATH}/${slug}`

/** Sections d'une page marque, dans l'ordre d'affichage. */
export const BRAND_SECTIONS = [
  { id: 'reels', title: 'Reels Instagram', types: ['instagram_reel'], format: 'portrait' },
  { id: 'stories', title: 'Stories et Highlights', types: ['instagram_story', 'instagram_highlight'], format: 'portrait' },
  { id: 'tiktok', title: 'Vidéos TikTok', types: ['tiktok_video'], format: 'portrait' },
  { id: 'photos', title: 'Photos UGC', types: ['ugc_photo'], format: 'photo' },
  { id: 'unboxing', title: 'Unboxing', types: ['unboxing'], format: 'portrait' },
  { id: 'autres', title: 'Autres contenus', types: ['other'], format: 'portrait' },
] as const satisfies readonly { id: string; title: string; types: readonly ContentType[]; format: 'portrait' | 'photo' }[]

export type BrandSectionId = (typeof BRAND_SECTIONS)[number]['id']

/** Regroupe les contenus par section ; les sections vides sont omises (rien d'inventé). */
export function groupBrandItems<T extends { contentType: ContentType }>(items: readonly T[]) {
  return BRAND_SECTIONS.map((section) => ({
    ...section,
    items: items.filter((i) => (section.types as readonly ContentType[]).includes(i.contentType)),
  })).filter((s) => s.items.length > 0)
}

const META_MAX = 160

function truncate(text: string, max = META_MAX): string {
  const clean = text.replace(/\s+/g, ' ').trim()
  if (clean.length <= max) return clean
  const cut = clean.slice(0, max - 1)
  return `${cut.slice(0, Math.max(cut.lastIndexOf(' '), max - 20)).trimEnd()}…`
}

/**
 * Description pour les moteurs et les aperçus de partage. Utilise la
 * description saisie par Leena ; sinon un texte neutre qui ne décrit que
 * ce qui existe réellement.
 */
export function brandMetaDescription(
  brand: { name: string; description: string | null },
  items: readonly { contentType: ContentType }[],
): string {
  if (brand.description?.trim()) return truncate(brand.description)
  const sections = groupBrandItems(items)
  if (sections.length === 0) {
    return `${brand.name}, marque partenaire de Leena, créatrice UGC beauté en Algérie (LeenaGlow).`
  }
  const total = items.length
  const kinds = sections.map((s) => s.title.toLowerCase()).join(', ')
  return truncate(
    `Collaboration UGC entre LeenaGlow et ${brand.name} : ${total} contenu${total > 1 ? 's' : ''} publié${total > 1 ? 's' : ''} (${kinds}).`,
  )
}

/** Marques précédente et suivante dans l'ordre défini par Leena (circulaire). */
export function brandNeighbors<T extends { slug: string }>(list: readonly T[], slug: string): { previous: T | null; next: T | null } {
  const index = list.findIndex((b) => b.slug === slug)
  if (index === -1 || list.length < 2) return { previous: null, next: null }
  return {
    previous: list[(index - 1 + list.length) % list.length] ?? null,
    next: list[(index + 1) % list.length] ?? null,
  }
}

export function contentCountLabel(n: number): string {
  if (n === 0) return 'Contenus à venir'
  return `${n} contenu${n > 1 ? 's' : ''} publié${n > 1 ? 's' : ''}`
}
