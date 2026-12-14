import { mkdtemp, rm } from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { PGlite } from '@electric-sql/pglite'
import { eq } from 'drizzle-orm'
import { drizzle } from 'drizzle-orm/pglite'
import { migrate } from 'drizzle-orm/pglite/migrator'
import sharp from 'sharp'
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Database } from '@/lib/db/client'
import * as schema from '@/lib/db/schema'
import { seedDatabase } from '@/lib/db/seed'
import { AppError, NotFoundError, UnauthorizedError } from '@/lib/errors'
import { LocalStorageDriver } from '@/lib/storage/local'
import { processUploadedImage } from '@/lib/storage/process-image'

let client: PGlite
let db: Database
let tempDir: string
let driver: LocalStorageDriver
const mockRequireAdmin = vi.fn()

vi.mock('@/lib/db/client', () => ({
  getDb: () => db,
}))

vi.mock('@/lib/auth/guard', () => ({
  requireAdmin: () => mockRequireAdmin(),
}))

vi.mock('@/lib/storage', () => ({
  getStorageDriver: () => driver,
}))

import {
  createAdminPortfolioItem,
  deleteAdminPortfolioItem,
  listAdminPortfolio,
  reorderAdminPortfolioItems,
  setPortfolioItemPublished,
  updateAdminPortfolioItem,
} from '@/lib/db/queries/admin-portfolio'

beforeAll(async () => {
  tempDir = await mkdtemp(path.join(os.tmpdir(), 'leenaglow-portfolio-'))
  driver = new LocalStorageDriver(tempDir)
  client = new PGlite()
  const pg = drizzle(client, { schema })
  await migrate(pg, { migrationsFolder: './drizzle' })
  db = pg as unknown as Database
  await seedDatabase(db)
})

afterAll(async () => {
  await client.close()
  await rm(tempDir, { recursive: true, force: true })
})

beforeEach(() => {
  mockRequireAdmin.mockReset()
  mockRequireAdmin.mockResolvedValue({
    user: { id: 'a1', email: 'admin@leenaglow.test', name: 'Leena', role: 'admin' },
    sessionId: 's1',
    expiresAt: new Date(Date.now() + 60_000),
  })
})

describe('admin-portfolio (intégration PGlite)', () => {
  it('refuse toutes les opérations sans session admin', async () => {
    mockRequireAdmin.mockRejectedValue(new UnauthorizedError())
    await expect(listAdminPortfolio()).rejects.toBeInstanceOf(UnauthorizedError)
    await expect(
      createAdminPortfolioItem({
        brandId: null,
        title: 'NoAuth',
        description: null,
        contentType: 'instagram_reel',
        platform: 'instagram',
        externalUrl: null,
        thumbnailUrl: null,
        category: 'skincare',
        publicationDate: null,
        displayOrder: 1,
        isPublished: false,
        showInGeneralPortfolio: true,
      }),
    ).rejects.toBeInstanceOf(UnauthorizedError)

    mockRequireAdmin.mockRejectedValue(new AppError('FORBIDDEN', 'Accès refusé.'))
    await expect(listAdminPortfolio()).rejects.toMatchObject({ code: 'FORBIDDEN' })
  })

  it('refuse une marque inexistante et protège un média encore référencé par un autre contenu', async () => {
    await expect(
      createAdminPortfolioItem({
        brandId: '00000000-0000-0000-0000-000000000000',
        title: 'Marque absente',
        description: null,
        contentType: 'instagram_reel',
        platform: 'instagram',
        externalUrl: null,
        thumbnailUrl: null,
        category: 'skincare',
        publicationDate: null,
        displayOrder: 1,
        isPublished: false,
        showInGeneralPortfolio: true,
      }),
    ).rejects.toBeInstanceOf(NotFoundError)

    const png = await sharp({
      create: { width: 200, height: 300, channels: 3, background: { r: 36, g: 64, b: 47 } },
    })
      .png()
      .toBuffer()
    const imgShared = await processUploadedImage(png, 'thumbnail', 5 * 1024 * 1024)
    const imgOld = await processUploadedImage(png, 'thumbnail', 5 * 1024 * 1024)
    const sharedUrl = await driver.put(imgShared.key, imgShared.buffer, imgShared.contentType)
    const oldUrl = await driver.put(imgOld.key, imgOld.buffer, imgOld.contentType)

    const [bissane] = await db.select().from(schema.brands).where(eq(schema.brands.slug, 'bissane-lab'))

    // Deux contenus partagent sharedUrl, un a oldUrl.
    const item1 = await createAdminPortfolioItem({
      brandId: bissane!.id,
      title: 'TEST Reel 1',
      description: 'Desc 1',
      contentType: 'instagram_reel',
      platform: 'instagram',
      externalUrl: 'https://www.instagram.com/reel/test-1/',
      thumbnailUrl: sharedUrl,
      category: 'skincare',
      publicationDate: '2026-12-01',
      displayOrder: 1,
      isPublished: false,
      showInGeneralPortfolio: true,
    })

    const item2 = await createAdminPortfolioItem({
      brandId: null,
      title: 'TEST Indépendant',
      description: null,
      contentType: 'tiktok_video',
      platform: 'tiktok',
      externalUrl: 'https://www.tiktok.com/@leena/video/1',
      thumbnailUrl: sharedUrl,
      category: 'cheveux',
      publicationDate: null,
      displayOrder: 2,
      isPublished: true,
      showInGeneralPortfolio: true,
    })

    // Suppression de item1 : sharedUrl est encore utilisé par item2 -> fichier conservé !
    await deleteAdminPortfolioItem(item1.id)
    expect(await driver.exists(imgShared.key)).toBe(true)

    // Remplacement de sharedUrl sur item2 par oldUrl -> sharedUrl n'est plus référencé -> supprimé !
    const { item: updated2 } = await updateAdminPortfolioItem(item2.id, {
      brandId: null,
      title: 'TEST Indépendant Modifié',
      description: null,
      contentType: 'tiktok_video',
      platform: 'tiktok',
      externalUrl: 'https://www.tiktok.com/@leena/video/1',
      thumbnailUrl: oldUrl,
      category: 'cheveux',
      publicationDate: null,
      displayOrder: 2,
      isPublished: true,
      showInGeneralPortfolio: true,
    })
    expect(updated2.isPublished).toBe(true)
    expect(await driver.exists(imgShared.key)).toBe(false)
    expect(await driver.exists(imgOld.key)).toBe(true)

    await deleteAdminPortfolioItem(item2.id)
    expect(await driver.exists(imgOld.key)).toBe(false)
  })

  it('gère publication, dépublication et réordonnancement transactionnel', async () => {
    const draftWithoutUrl = await createAdminPortfolioItem({
      brandId: null,
      title: 'TEST Brouillon sans lien',
      description: null,
      contentType: 'instagram_reel',
      platform: 'instagram',
      externalUrl: null,
      thumbnailUrl: null,
      category: 'skincare',
      publicationDate: null,
      displayOrder: 10,
      isPublished: false,
      showInGeneralPortfolio: true,
    })

    await expect(setPortfolioItemPublished(draftWithoutUrl.id, true)).rejects.toBeInstanceOf(AppError)

    const ugcPhoto = await createAdminPortfolioItem({
      brandId: null,
      title: 'TEST Photo UGC',
      description: null,
      contentType: 'ugc_photo',
      platform: 'other',
      externalUrl: null,
      thumbnailUrl: null,
      category: 'skincare',
      publicationDate: null,
      displayOrder: 11,
      isPublished: false,
      showInGeneralPortfolio: true,
    })

    const published = await setPortfolioItemPublished(ugcPhoto.id, true)
    expect(published.isPublished).toBe(true)

    await reorderAdminPortfolioItems([ugcPhoto.id, draftWithoutUrl.id])
    const { items } = await listAdminPortfolio()
    expect(items[0]?.id).toBe(ugcPhoto.id)
    expect(items[1]?.id).toBe(draftWithoutUrl.id)

    await deleteAdminPortfolioItem(ugcPhoto.id)
    await deleteAdminPortfolioItem(draftWithoutUrl.id)
  })
})
