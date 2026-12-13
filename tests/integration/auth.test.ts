import { PGlite } from '@electric-sql/pglite'
import { eq } from 'drizzle-orm'
import { drizzle } from 'drizzle-orm/pglite'
import { migrate } from 'drizzle-orm/pglite/migrator'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import { createAdminUser, resetAdminPassword } from '@/lib/auth/admin-users'
import { createAuth } from '@/lib/auth/core'
import type { Database } from '@/lib/db/client'
import * as schema from '@/lib/db/schema'
import { ConflictError, NotFoundError, UnauthorizedError } from '@/lib/errors'

vi.mock('next/headers', () => ({
  headers: async () => new Headers(),
}))

import { getAdminOverview } from '@/lib/db/queries/admin'

let client: PGlite
let db: Database

beforeAll(async () => {
  process.env.DATABASE_URL ??= 'postgres://postgres:postgres@127.0.0.1:5433/postgres'
  client = new PGlite()
  const pg = drizzle(client, { schema })
  await migrate(pg, { migrationsFolder: './drizzle' })
  db = pg as unknown as Database
})

afterAll(async () => {
  await client.close()
})

describe('authentification et schéma Phase 4', () => {
  it('crée un compte admin avec mot de passe haché (jamais en clair)', async () => {
    const plainPassword = 'LeenaTestPassword!2026'
    const created = await createAdminUser(db, {
      email: 'admin@leenaglow.test',
      name: 'Leena',
      password: plainPassword,
    })

    expect(created.email).toBe('admin@leenaglow.test')
    expect(created.role).toBe('admin')

    const [acc] = await db.select().from(schema.account).where(eq(schema.account.userId, created.id))
    expect(acc?.password).toBeTruthy()
    expect(acc?.password).not.toBe(plainPassword)
    expect(acc?.password?.length).toBeGreaterThan(40)
  })

  it('refuse un mot de passe de moins de 12 caractères', async () => {
    await expect(
      createAdminUser(db, { email: 'short@leenaglow.test', password: 'short' }),
    ).rejects.toThrow()
  })

  it('refuse la création d’un email en doublon', async () => {
    await expect(
      createAdminUser(db, { email: 'admin@leenaglow.test', password: 'AnotherStrongPassword!2026' }),
    ).rejects.toBeInstanceOf(ConflictError)
  })

  it('réinitialise le mot de passe et révoque les sessions actives', async () => {
    const [u] = await db.select().from(schema.user).where(eq(schema.user.email, 'admin@leenaglow.test'))
    expect(u).toBeDefined()

    await db.insert(schema.session).values({
      id: 'sess-to-revoke',
      token: 'token-to-revoke',
      userId: u!.id,
      expiresAt: new Date(Date.now() + 60_000),
    })

    await resetAdminPassword(db, {
      email: 'admin@leenaglow.test',
      password: 'NewStrongPassword!2026',
    })

    const remainingSessions = await db.select().from(schema.session).where(eq(schema.session.userId, u!.id))
    expect(remainingSessions).toHaveLength(0)

    await expect(
      resetAdminPassword(db, { email: 'unknown@leenaglow.test', password: 'NewStrongPassword!2026' }),
    ).rejects.toBeInstanceOf(NotFoundError)
  })

  it('désactive l’inscription publique dans Better Auth', async () => {
    const auth = createAuth(db, { baseURL: 'http://127.0.0.1:3000' })
    await expect(
      auth.api.signUpEmail({
        body: {
          email: 'intruder@leenaglow.test',
          password: 'IntruderPassword!2026',
          name: 'Intruder',
        },
      }),
    ).rejects.toThrow()
  })

  it('refuse getAdminOverview() sans session valide', async () => {
    await expect(getAdminOverview()).rejects.toBeInstanceOf(UnauthorizedError)
  })
})
