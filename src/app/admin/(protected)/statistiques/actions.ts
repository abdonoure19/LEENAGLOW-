'use server'

import { updateTag } from 'next/cache'
import { requireAdmin } from '@/lib/auth/guard'
import { CACHE_TAGS } from '@/lib/cache-tags'
import { type AdminStatisticsData, updateAdminStatistics } from '@/lib/db/queries/admin-stats'
import { type ActionResult, runAction } from '@/lib/errors'
import { statisticsInputSchema } from '@/lib/validation/schemas'

export async function updateStatisticsAction(
  _prevState: ActionResult<AdminStatisticsData> | null,
  formData: FormData,
): Promise<ActionResult<AdminStatisticsData>> {
  return runAction('updateStatisticsAction', async () => {
    await requireAdmin()
    const parsed = statisticsInputSchema.parse({
      instagramFollowers: formData.get('instagramFollowers') ?? '',
      instagramFollowing: formData.get('instagramFollowing') ?? '',
      tiktokFollowers: formData.get('tiktokFollowers') ?? '',
      tiktokLikes: formData.get('tiktokLikes') ?? '',
      mostViewedVideo: formData.get('mostViewedVideo') ?? '',
    })

    const updated = await updateAdminStatistics(parsed)
    updateTag(CACHE_TAGS.statistics)
    return updated
  })
}
