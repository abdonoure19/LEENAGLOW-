import { PGlite } from '@electric-sql/pglite'
import { eq } from 'drizzle-orm'
import { drizzle } from 'drizzle-orm/pglite'
import { migrate } from 'drizzle-orm/pglite/migrator'
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Database } from '@/lib/db/client'
import * as schema from '@/lib/db/schema'
import { seedDatabase } from '@/lib/db/seed'
import { AppError, UnauthorizedError } from '@/lib/errors'

let client: PGlite
let db: Database
const mockRequireAdmin = vi.fn()

vi.mock('@/lib/db/client', () => ({
  getDb: () => db,
}))

vi.mock('@/lib/auth/guard', () => ({
  requireAdmin: () => mockRequireAdmin(),
}))

import {
  getAdminStatistics,
  STATISTICS_HISTORY_LIMIT,
  updateAdminStatistics,
} from '@/lib/db/queries/admin-stats'

beforeAll(async () => {
  client = new PGlite()
  const pg = drizzle(client, { schema })
  await migrate(pg, { migrationsFolder: './drizzle' })
  db = pg as unknown as Database
  await seedDatabase(db)
})

afterAll(async () => {
  await client.close()
})

beforeEach(() => {
  mockRequireAdmin.mockReset()
})

describe('admin-stats (intégration PGlite)', () => {
  it('refuse getAdminStatistics et updateAdminStatistics sans session admin', async () => {
    mockRequireAdmin.mockRejectedValue(new UnauthorizedError())
    await expect(getAdminStatistics()).rejects.toBeInstanceOf(UnauthorizedError)
    await expect(
      updateAdminStatistics({
        instagramFollowers: 25000,
        instagramFollowing: null,
        tiktokFollowers: 10000,
        tiktokLikes: 300000,
        mostViewedVideo: 500000,
      }),
    ).rejects.toBeInstanceOf(UnauthorizedError)

    mockRequireAdmin.mockRejectedValue(new AppError('FORBIDDEN', 'Accès refusé.'))
    await expect(getAdminStatistics()).rejects.toMatchObject({ code: 'FORBIDDEN' })
  })

  it('met à jour statistics, enregistre statistics_history et conserve au plus 10 relevés', async () => {
    mockRequireAdmin.mockResolvedValue({
      user: { id: 'a1', email: 'admin@leenaglow.test', name: 'Leena', role: 'admin' },
      sessionId: 's1',
      expiresAt: new Date(Date.now() + 60_000),
    })

    for (let i = 1; i <= 12; i++) {
      await updateAdminStatistics({
        instagramFollowers: 22300 + i * 100,
        instagramFollowing: 2281 + i,
        tiktokFollowers: 9895 + i * 10,
        tiktokLikes: 283100 + i * 1000,
        mostViewedVideo: 461400 + i * 1000,
      })
    }

    const data = await getAdminStatistics()
    expect(data.current?.instagramFollowers).toBe(22300 + 12 * 100)
    expect(data.current?.instagramFollowing).toBe(2281 + 12)
    expect(data.history).toHaveLength(STATISTICS_HISTORY_LIMIT)

    const allHistory = await db.select().from(schema.statisticsHistory)
    expect(allHistory).toHaveLength(STATISTICS_HISTORY_LIMIT)

    const [statsRow] = await db.select().from(schema.statistics).where(eq(schema.statistics.id, 1))
    expect(statsRow?.tiktokFollowers).toBe(9895 + 12 * 10)
  })
})
