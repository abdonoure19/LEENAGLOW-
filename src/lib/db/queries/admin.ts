import 'server-only'
import { count, eq } from 'drizzle-orm'
import type { AdminOverviewData } from '@/components/admin/OverviewGrid'
import { requireAdmin } from '@/lib/auth/guard'
import { getDb } from '../client'
import { brands, portfolioItems, statistics } from '../schema'

/**
 * Lecture de la vue d'ensemble du dashboard (cahier §7.4).
 * Protégée côté serveur par `requireAdmin()` : aucune donnée privée n'est
 * accessible sans session valide et rôle `admin`, même sans proxy.
 */
export async function getAdminOverview(): Promise<AdminOverviewData> {
  await requireAdmin()
  const db = getDb()

  const [[statsRow], [brandsCount], [itemsCount]] = await Promise.all([
    db
      .select({
        instagramFollowers: statistics.instagramFollowers,
        tiktokFollowers: statistics.tiktokFollowers,
        tiktokLikes: statistics.tiktokLikes,
        mostViewedVideo: statistics.mostViewedVideo,
        updatedAt: statistics.updatedAt,
      })
      .from(statistics)
      .where(eq(statistics.id, 1))
      .limit(1),
    db.select({ total: count() }).from(brands).where(eq(brands.isActive, true)),
    db.select({ total: count() }).from(portfolioItems).where(eq(portfolioItems.isPublished, true)),
  ])

  return {
    instagramFollowers: statsRow?.instagramFollowers ?? null,
    tiktokFollowers: statsRow?.tiktokFollowers ?? null,
    tiktokLikes: statsRow?.tiktokLikes ?? null,
    mostViewedVideo: statsRow?.mostViewedVideo ?? null,
    activeBrandsCount: brandsCount?.total ?? 0,
    publishedItemsCount: itemsCount?.total ?? 0,
    statisticsUpdatedAt: statsRow?.updatedAt ?? null,
  }
}
