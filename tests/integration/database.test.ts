import { PGlite } from '@electric-sql/pglite'
import { eq } from 'drizzle-orm'
import { drizzle } from 'drizzle-orm/pglite'
import { migrate } from 'drizzle-orm/pglite/migrator'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import type { Database } from '@/lib/db/client'
import * as schema from '@/lib/db/schema'
import { seedDatabase } from '@/lib/db/seed'
import { INITIAL_BRANDS } from '@/lib/db/seed-data'

/*
 * Base PostgreSQL réelle (PGlite, en mémoire) avec les migrations du dépôt :
 * on teste le vrai schéma, ses contraintes et le seed.
 */
let client: PGlite
let db: Database

beforeAll(async () => {
  client = new PGlite()
  const pg = drizzle(client, { schema })
  await migrate(pg, { migrationsFolder: './drizzle' })
  db = pg as unknown as Database
})

afterAll(async () => {
  await client.close()
})

async function expectDbError(promise: Promise<unknown>, code: string) {
  const error = await promise.then(() => null, (e: unknown) => e)
  expect(error, 'la base aurait dû refuser cette écriture').not.toBeNull()
  const found = [error, (error as { cause?: unknown }).cause].some((e) => (e as { code?: string } | undefined)?.code === code)
  expect(found, `code PostgreSQL attendu : ${code}`).toBe(true)
}

describe('seed', () => {
  it('initialise exactement les données du cahier', async () => {
    const report = await seedDatabase(db)
    expect(report).toEqual({ brandsInserted: 10, statisticsInserted: true, settingsInserted: true })

    const rows = await db.select().from(schema.brands).orderBy(schema.brands.displayOrder)
    expect(rows.map((b) => b.name)).toEqual(INITIAL_BRANDS.map((b) => b.name))
    expect(rows.every((b) => b.isActive && b.logoUrl === null)).toBe(true)

    const [stats] = await db.select().from(schema.statistics)
    expect(stats).toMatchObject({ instagramFollowers: 22300, instagramFollowing: 2281, tiktokFollowers: 9895, tiktokLikes: 283100, mostViewedVideo: 461400 })
    expect(stats?.updatedAt.toISOString()).toBe('2026-12-13T12:00:00.000Z')

    expect(await db.select().from(schema.statisticsHistory)).toHaveLength(1)
    expect(await db.select().from(schema.portfolioItems)).toHaveLength(0) // aucun contenu inventé
  })

  it('est idempotent et ne crée aucun doublon', async () => {
    expect(await seedDatabase(db)).toEqual({ brandsInserted: 0, statisticsInserted: false, settingsInserted: false })
    expect(await db.select().from(schema.brands)).toHaveLength(10)
    expect(await db.select().from(schema.statisticsHistory)).toHaveLength(1)
  })

  it("n'écrase jamais les statistiques mises à jour par Leena", async () => {
    await db.update(schema.statistics).set({ instagramFollowers: 25000 }).where(eq(schema.statistics.id, 1))
    await seedDatabase(db)
    const [stats] = await db.select().from(schema.statistics)
    expect(stats?.instagramFollowers).toBe(25000)
  })

  it('ne recrée pas une marque supprimée par Leena', async () => {
    await db.delete(schema.brands).where(eq(schema.brands.slug, 'nara'))
    await seedDatabase(db)
    expect(await db.select().from(schema.brands)).toHaveLength(9)
  })
})

describe('contraintes de la base', () => {
  it('refuse un slug en double', async () => {
    await expectDbError(db.insert(schema.brands).values({ name: 'Biova bis', slug: 'biova' }), '23505')
  })

  it('refuse un slug mal formé', async () => {
    await expectDbError(db.insert(schema.brands).values({ name: 'X', slug: 'Pas Bon' }), '23514')
  })

  it('refuse des statistiques négatives', async () => {
    await expectDbError(db.update(schema.statistics).set({ tiktokLikes: -1 }).where(eq(schema.statistics.id, 1)), '23514')
  })

  it('interdit une seconde ligne de statistiques', async () => {
    await expectDbError(
      db.insert(schema.statistics).values({ id: 2, instagramFollowers: 1, tiktokFollowers: 1, tiktokLikes: 1, mostViewedVideo: 1 }),
      '23514',
    )
  })

  it('refuse un lien externe non https', async () => {
    await expectDbError(
      db.insert(schema.portfolioItems).values({ title: 'T', contentType: 'tiktok_video', platform: 'tiktok', category: 'skincare', externalUrl: 'javascript:alert(1)' }),
      '23514',
    )
  })

  it('crée un contenu en brouillon par défaut', async () => {
    const [item] = await db
      .insert(schema.portfolioItems)
      .values({ title: 'Test', contentType: 'ugc_photo', platform: 'other', category: 'skincare' })
      .returning()
    expect(item?.isPublished).toBe(false)
    await db.delete(schema.portfolioItems).where(eq(schema.portfolioItems.id, item!.id))
  })

  it('empêche la suppression silencieuse d’une marque qui a des contenus', async () => {
    const [brand] = await db.select().from(schema.brands).where(eq(schema.brands.slug, 'biova'))
    await db.insert(schema.portfolioItems).values({ brandId: brand!.id, title: 'Reel', contentType: 'instagram_reel', platform: 'instagram', category: 'skincare' })
    await expectDbError(db.delete(schema.brands).where(eq(schema.brands.id, brand!.id)), '23001')
    expect(await db.select().from(schema.brands).where(eq(schema.brands.slug, 'biova'))).toHaveLength(1)
  })

  it('met à jour updated_at automatiquement', async () => {
    const [before] = await db.select().from(schema.brands).where(eq(schema.brands.slug, 'vg'))
    await new Promise((r) => setTimeout(r, 10))
    const [after] = await db.update(schema.brands).set({ description: 'Test' }).where(eq(schema.brands.slug, 'vg')).returning()
    expect(after!.updatedAt.getTime()).toBeGreaterThan(before!.updatedAt.getTime())
  })
})
