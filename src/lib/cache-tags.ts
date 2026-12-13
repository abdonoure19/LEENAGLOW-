/**
 * Étiquettes de cache. Chaque mutation du dashboard invalidera les
 * étiquettes concernées (revalidateTag), sans rebuild du site.
 */
export const CACHE_TAGS = {
  statistics: 'statistics',
  brands: 'brands',
  brand: (slug: string) => `brand:${slug}`,
  portfolio: 'portfolio',
  settings: 'settings',
} as const
