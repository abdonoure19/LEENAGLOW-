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
import { AppError, ConflictError, UnauthorizedError } from '@/lib/errors'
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
  createAdminBrand,
  deleteAdminBrand,
  listAdminBrands,
  reorderAdminBrands,
  toggleAdminBrandActive,
  updateAdminBrand,
} from '@/lib/db/queries/admin-brands'

beforeAll(async () => {
  tempDir = await mkdtemp(path.join(os.tmpdir(), 'leenaglow-brands-'))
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

describe('admin-brands (intégration PGlite)', () => {
  it('refuse toutes les opérations sans session admin', async () => {
    mockRequireAdmin.mockRejectedValue(new UnauthorizedError())
    await expect(listAdminBrands()).rejects.toBeInstanceOf(UnauthorizedError)
    await expect(
      createAdminBrand({
        name: 'NoAuth',
        slug: 'noauth',
        logoUrl: null,
        description: null,
        category: null,
        displayOrder: 99,
        isActive: true,
      }),
    ).rejects.toBeInstanceOf(UnauthorizedError)

    mockRequireAdmin.mockRejectedValue(new AppError('FORBIDDEN', 'Accès refusé.'))
    await expect(listAdminBrands()).rejects.toMatchObject({ code: 'FORBIDDEN' })
  })

  it('crée, modifie, remplace le logo (sans supprimer un logo encore référencé) et réordonne', async () => {
    const png = await sharp({
      create: { width: 200, height: 200, channels: 3, background: { r: 36, g: 64, b: 47 } },
    })
      .png()
      .toBuffer()
    const img1 = await processUploadedImage(png, 'logo', 5 * 1024 * 1024)
    const img2 = await processUploadedImage(png, 'logo', 5 * 1024 * 1024)
    const url1 = await driver.put(img1.key, img1.buffer, img1.contentType)
    const url2 = await driver.put(img2.key, img2.buffer, img2.contentType)

    const brand = await createAdminBrand({
      name: 'TEST Marque Int',
      slug: 'test-marque-int',
      logoUrl: url1,
      description: 'Description initiale',
      category: 'Skincare',
      displayOrder: 50,
      isActive: true,
    })

    // Slug en doublon refusé (contrainte UNIQUE).
    await expect(
      createAdminBrand({
        name: 'Doublon',
        slug: 'test-marque-int',
        logoUrl: null,
        description: null,
        category: null,
        displayOrder: 51,
        isActive: true,
      }),
    ).rejects.toThrow()

    // Remplacement du logo -> ancien logo supprimé car plus référencé.
    await updateAdminBrand(brand.id, {
      name: 'TEST Marque Int Modifiée',
      slug: 'test-marque-int',
      logoUrl: url2,
      description: 'Nouvelle description',
      category: 'Maquillage',
      displayOrder: 50,
      isActive: true,
    })
    expect(await driver.exists(img1.key)).toBe(false)
    expect(await driver.exists(img2.key)).toBe(true)

    await toggleAdminBrandActive(brand.id, false)
    const list = await listAdminBrands()
    const found = list.find((b) => b.id === brand.id)
    expect(found?.isActive).toBe(false)

    // Réordonnancement transactionnel.
    const reordered = [...list.slice(1), list[0]!]
    await reorderAdminBrands(reordered.map((b) => b.id))
    const afterReorder = await listAdminBrands()
    expect(afterReorder[0]?.id).toBe(reordered[0]?.id)

    await deleteAdminBrand({ id: brand.id, mode: 'delete', confirmName: 'TEST Marque Int Modifiée' })
    expect(await driver.exists(img2.key)).toBe(false)
  })

  it('respecte ON DELETE RESTRICT si des contenus sont liés et permet le détachement guidé', async () => {
    const brand = await createAdminBrand({
      name: 'TEST Marque Liée',
      slug: 'test-marque-liee',
      logoUrl: null,
      description: null,
      category: null,
      displayOrder: 60,
      isActive: true,
    })

    const [item] = await db
      .insert(schema.portfolioItems)
      .values({
        brandId: brand.id,
        title: 'TEST Reel lié',
        contentType: 'instagram_reel',
        platform: 'instagram',
        category: 'skincare',
        externalUrl: 'https://www.instagram.com/reel/test-5c/',
        isPublished: true,
      })
      .returning({ id: schema.portfolioItems.id })

    // Suppression directe refusée par ON DELETE RESTRICT.
    await expect(
      deleteAdminBrand({ id: brand.id, mode: 'delete', confirmName: 'TEST Marque Liée' }),
    ).rejects.toBeInstanceOf(ConflictError)

    // Saisie du mauvais nom refusée.
    await expect(
      deleteAdminBrand({ id: brand.id, mode: 'detach', confirmName: 'Mauvais nom' }),
    ).rejects.toBeInstanceOf(AppError)

    // Détachement guidé : le contenu devient un brouillon général (brandId = null, isPublished = false).
    await deleteAdminBrand({ id: brand.id, mode: 'detach', confirmName: 'TEST Marque Liée' })
    const [detached] = await db
      .select()
      .from(schema.portfolioItems)
      .where(eq(schema.portfolioItems.id, item!.id))
    expect(detached?.brandId).toBeNull()
    expect(detached?.isPublished).toBe(false)
  })
})
