import { PGlite } from '@electric-sql/pglite'
import { eq } from 'drizzle-orm'
import { drizzle } from 'drizzle-orm/pglite'
import { migrate } from 'drizzle-orm/pglite/migrator'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import type { Database } from '@/lib/db/client'
import { selectActiveBrands, selectBrandPage, selectBrandSummaries, selectGeneralPortfolio, selectSettings, selectStatistics } from '@/lib/db/queries/public-data'
import * as schema from '@/lib/db/schema'
import { seedDatabase } from '@/lib/db/seed'
import { INITIAL_BRANDS } from '@/lib/db/seed-data'

/*
 * Règles de visibilité publique (cahier §9, §13) vérifiées sur le vrai schéma :
 * seuls les marques actives et les contenus publiés apparaissent.
 */
let client: PGlite
let db: Database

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

async function brandId(slug: string): Promise<string> {
  const [row] = await db.select({ id: schema.brands.id }).from(schema.brands).where(eq(schema.brands.slug, slug))
  if (!row) throw new Error(`marque absente : ${slug}`)
  return row.id
}

describe('lectures publiques', () => {
  it('renvoie les statistiques et les paramètres initiaux', async () => {
    expect(await selectStatistics(db)).toMatchObject({ instagramFollowers: 22300, tiktokFollowers: 9895 })
    expect(await selectSettings(db)).toMatchObject({ whatsappNumber: '213674133175', instagramHandle: '@leena_ugc_creator' })
  })

  it('renvoie les marques actives dans l’ordre défini, sans colonnes internes', async () => {
    const brands = await selectActiveBrands(db)
    expect(brands.map((b) => b.name)).toEqual(INITIAL_BRANDS.map((b) => b.name))
    expect(Object.keys(brands[0] ?? {}).sort()).toEqual(['category', 'description', 'logoUrl', 'name', 'slug'])
  })

  it('masque une marque désactivée et respecte un nouvel ordre', async () => {
    await db.update(schema.brands).set({ isActive: false }).where(eq(schema.brands.slug, 'biova'))
    await db.update(schema.brands).set({ displayOrder: 1 }).where(eq(schema.brands.slug, 'nara'))
    const names = (await selectActiveBrands(db)).map((b) => b.name)
    expect(names).not.toContain('Biova')
    expect(names[0]).toBe('Nara')
    expect(names).toHaveLength(9)
  })

  it('portfolio : uniquement publié, coché « général », et marque active', async () => {
    const bissane = await brandId('bissane-lab')
    const biova = await brandId('biova') // désactivée au test précédent
    const base = { contentType: 'instagram_reel' as const, platform: 'instagram' as const, category: 'skincare' as const, externalUrl: 'https://www.instagram.com/reel/abc/' }
    await db.insert(schema.portfolioItems).values([
      { ...base, title: 'Publié général', brandId: bissane, isPublished: true, displayOrder: 2 },
      { ...base, title: 'Brouillon', brandId: bissane, isPublished: false },
      { ...base, title: 'Page marque seulement', brandId: bissane, isPublished: true, showInGeneralPortfolio: false },
      { ...base, title: 'Marque désactivée', brandId: biova, isPublished: true },
      { ...base, title: 'Sans marque', brandId: null, isPublished: true, displayOrder: 1, category: 'maquillage' },
    ])

    const items = await selectGeneralPortfolio(db)
    expect(items.map((i) => i.title)).toEqual(['Sans marque', 'Publié général'])
    expect(items[0]?.brand).toBeNull()
    expect(items[1]?.brand).toEqual({ name: 'Bissane Lab', slug: 'bissane-lab' })
  })

  it('un contenu redevient visible quand sa marque est réactivée', async () => {
    await db.update(schema.brands).set({ isActive: true }).where(eq(schema.brands.slug, 'biova'))
    const titles = (await selectGeneralPortfolio(db)).map((i) => i.title)
    expect(titles).toContain('Marque désactivée')
    expect(titles).not.toContain('Brouillon')
    expect(titles).not.toContain('Page marque seulement')
  })
})

describe('pages de collaboration', () => {
  it('page marque : contenus publiés, y compris réservés à la marque, sans brouillon', async () => {
    const page = await selectBrandPage(db, 'bissane-lab')
    expect(page?.brand).toMatchObject({ name: 'Bissane Lab', slug: 'bissane-lab' })
    const titles = page?.items.map((i) => i.title)
    expect(titles).toEqual(['Page marque seulement', 'Publié général']) // ordre d'affichage croissant
    expect(titles).not.toContain('Brouillon')
    expect(page?.items[1]?.brand).toEqual({ name: 'Bissane Lab', slug: 'bissane-lab' })
  })

  it('page marque : null pour une marque inconnue ou désactivée', async () => {
    expect(await selectBrandPage(db, 'inconnue')).toBeNull()
    await db.update(schema.brands).set({ isActive: false }).where(eq(schema.brands.slug, 'biova'))
    expect(await selectBrandPage(db, 'biova')).toBeNull()
  })

  it('page marque active sans contenu : marque présente, liste vide', async () => {
    const page = await selectBrandPage(db, 'glow-me')
    expect(page?.brand.name).toBe('Glow Me')
    expect(page?.items).toEqual([])
  })

  it('résumés : marques actives seulement, avec le nombre de contenus publiés', async () => {
    const summaries = await selectBrandSummaries(db)
    expect(summaries.map((b) => b.slug)).not.toContain('biova')
    expect(summaries).toHaveLength(9)
    expect(summaries.find((b) => b.slug === 'bissane-lab')?.contentCount).toBe(2)
    expect(summaries.find((b) => b.slug === 'glow-me')?.contentCount).toBe(0)
    expect(typeof summaries[0]?.contentCount).toBe('number')
    // même ordre que la liste publique des marques
    expect(summaries.map((b) => b.slug)).toEqual((await selectActiveBrands(db)).map((b) => b.slug))
  })
})
