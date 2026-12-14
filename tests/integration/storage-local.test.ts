import { mkdtemp, rm } from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { PGlite } from '@electric-sql/pglite'
import { eq } from 'drizzle-orm'
import { drizzle } from 'drizzle-orm/pglite'
import { migrate } from 'drizzle-orm/pglite/migrator'
import sharp from 'sharp'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import type { Database } from '@/lib/db/client'
import * as schema from '@/lib/db/schema'
import { LocalStorageDriver } from '@/lib/storage/local'
import { processUploadedImage } from '@/lib/storage/process-image'
import { deleteMediaIfUnreferenced } from '@/lib/storage/references'

let tempDir: string
let driver: LocalStorageDriver
let client: PGlite
let db: Database

beforeAll(async () => {
  tempDir = await mkdtemp(path.join(os.tmpdir(), 'leenaglow-storage-'))
  driver = new LocalStorageDriver(tempDir)
  client = new PGlite()
  const pg = drizzle(client, { schema })
  await migrate(pg, { migrationsFolder: './drizzle' })
  db = pg as unknown as Database
})

afterAll(async () => {
  await client.close()
  await rm(tempDir, { recursive: true, force: true })
})

describe('LocalStorageDriver & deleteMediaIfUnreferenced', () => {
  it('stocke, lit, vérifie et supprime uniquement si le média n’est plus référencé', async () => {
    const png = await sharp({
      create: { width: 400, height: 400, channels: 3, background: { r: 233, g: 220, b: 198 } },
    })
      .png()
      .toBuffer()

    const processed = await processUploadedImage(png, 'logo', 5 * 1024 * 1024)
    const url = await driver.put(processed.key, processed.buffer, processed.contentType)

    expect(url).toBe(`/api/media/${processed.key}`)
    expect(await driver.exists(processed.key)).toBe(true)

    const loaded = await driver.get(processed.key)
    expect(loaded?.contentType).toBe('image/webp')
    expect(loaded?.body.equals(processed.buffer)).toBe(true)

    // Référencé par une marque : suppression refusée.
    const [brand] = await db
      .insert(schema.brands)
      .values({ name: 'TEST Media Brand', slug: 'test-media-brand', logoUrl: url })
      .returning({ id: schema.brands.id })

    const blocked = await deleteMediaIfUnreferenced(db, driver, url)
    expect(blocked).toEqual({ deleted: false, reason: 'still_referenced' })
    expect(await driver.exists(processed.key)).toBe(true)

    // Détaché : la suppression réussit.
    await db.update(schema.brands).set({ logoUrl: null }).where(eq(schema.brands.id, brand!.id))
    const removed = await deleteMediaIfUnreferenced(db, driver, url)
    expect(removed).toEqual({ deleted: true })
    expect(await driver.exists(processed.key)).toBe(false)
    expect(await driver.get(processed.key)).toBeNull()
  })

  it('rejette toute traversée de chemin sur LocalStorageDriver', async () => {
    await expect(driver.put('../escape.webp', Buffer.from('x'), 'image/webp')).rejects.toThrow()
    expect(await driver.get('../escape.webp')).toBeNull()
    expect(await driver.exists('../../.env')).toBe(false)
  })
})
