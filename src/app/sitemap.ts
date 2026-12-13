import type { MetadataRoute } from 'next'
import { brandPath, COLLABORATIONS_PATH } from '@/lib/collaborations'
import { getBrandSummaries } from '@/lib/db/queries/public'
import { readOr } from '@/lib/db/queries/safe'
import { getSiteUrl } from '@/lib/env'

/** Plan du site : pages publiques et marques actives uniquement (jamais /admin). */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const site = getSiteUrl()
  const brands = await readOr('marques (sitemap)', getBrandSummaries, [])
  return [
    { url: `${site}/`, changeFrequency: 'weekly', priority: 1 },
    { url: `${site}${COLLABORATIONS_PATH}`, changeFrequency: 'weekly', priority: 0.8 },
    ...brands.map((b) => ({ url: `${site}${brandPath(b.slug)}`, changeFrequency: 'monthly' as const, priority: 0.6 })),
  ]
}
