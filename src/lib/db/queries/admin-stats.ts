import 'server-only'
import { desc, eq, notInArray } from 'drizzle-orm'
import { requireAdmin } from '@/lib/auth/guard'
import { statisticsInputSchema, type StatisticsInput } from '@/lib/validation/schemas'
import { getDb } from '../client'
import { statistics, statisticsHistory } from '../schema'

export const STATISTICS_HISTORY_LIMIT = 10

export type StatisticsRecord = {
  instagramFollowers: number
  instagramFollowing: number | null
  tiktokFollowers: number
  tiktokLikes: number
  mostViewedVideo: number
  updatedAt: Date
}

export type StatisticsHistoryEntry = {
  id: number
  instagramFollowers: number
  instagramFollowing: number | null
  tiktokFollowers: number
  tiktokLikes: number
  mostViewedVideo: number
  recordedAt: Date
}

export type AdminStatisticsData = {
  current: StatisticsRecord | null
  history: StatisticsHistoryEntry[]
}

/**
 * Lit les statistiques courantes et les 10 derniers relevés historiques.
 * Protégé côté serveur par `requireAdmin()`.
 */
export async function getAdminStatistics(): Promise<AdminStatisticsData> {
  await requireAdmin()
  const db = getDb()

  const [[current], history] = await Promise.all([
    db
      .select({
        instagramFollowers: statistics.instagramFollowers,
        instagramFollowing: statistics.instagramFollowing,
        tiktokFollowers: statistics.tiktokFollowers,
        tiktokLikes: statistics.tiktokLikes,
        mostViewedVideo: statistics.mostViewedVideo,
        updatedAt: statistics.updatedAt,
      })
      .from(statistics)
      .where(eq(statistics.id, 1))
      .limit(1),
    db
      .select({
        id: statisticsHistory.id,
        instagramFollowers: statisticsHistory.instagramFollowers,
        instagramFollowing: statisticsHistory.instagramFollowing,
        tiktokFollowers: statisticsHistory.tiktokFollowers,
        tiktokLikes: statisticsHistory.tiktokLikes,
        mostViewedVideo: statisticsHistory.mostViewedVideo,
        recordedAt: statisticsHistory.recordedAt,
      })
      .from(statisticsHistory)
      .orderBy(desc(statisticsHistory.recordedAt), desc(statisticsHistory.id))
      .limit(STATISTICS_HISTORY_LIMIT),
  ])

  return { current: current ?? null, history }
}

/**
 * Met à jour `statistics` (id = 1) et enregistre le relevé dans `statistics_history`
 * dans une même transaction en conservant uniquement les 10 derniers relevés.
 * Protégé côté serveur par `requireAdmin()`.
 */
export async function updateAdminStatistics(input: StatisticsInput): Promise<AdminStatisticsData> {
  await requireAdmin()
  const parsed = statisticsInputSchema.parse(input)
  const db = getDb()
  const now = new Date()

  return db.transaction(async (tx) => {
    const [current] = await tx
      .insert(statistics)
      .values({
        id: 1,
        ...parsed,
        updatedAt: now,
      })
      .onConflictDoUpdate({
        target: statistics.id,
        set: {
          ...parsed,
          updatedAt: now,
        },
      })
      .returning({
        instagramFollowers: statistics.instagramFollowers,
        instagramFollowing: statistics.instagramFollowing,
        tiktokFollowers: statistics.tiktokFollowers,
        tiktokLikes: statistics.tiktokLikes,
        mostViewedVideo: statistics.mostViewedVideo,
        updatedAt: statistics.updatedAt,
      })

    await tx.insert(statisticsHistory).values({
      ...parsed,
      recordedAt: now,
    })

    const recent = await tx
      .select({
        id: statisticsHistory.id,
        instagramFollowers: statisticsHistory.instagramFollowers,
        instagramFollowing: statisticsHistory.instagramFollowing,
        tiktokFollowers: statisticsHistory.tiktokFollowers,
        tiktokLikes: statisticsHistory.tiktokLikes,
        mostViewedVideo: statisticsHistory.mostViewedVideo,
        recordedAt: statisticsHistory.recordedAt,
      })
      .from(statisticsHistory)
      .orderBy(desc(statisticsHistory.recordedAt), desc(statisticsHistory.id))
      .limit(STATISTICS_HISTORY_LIMIT)

    if (recent.length > 0) {
      await tx.delete(statisticsHistory).where(
        notInArray(
          statisticsHistory.id,
          recent.map((r) => r.id),
        ),
      )
    }

    return {
      current: current ?? null,
      history: recent,
    }
  })
}
