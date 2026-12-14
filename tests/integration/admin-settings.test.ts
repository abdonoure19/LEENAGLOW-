import { PGlite } from '@electric-sql/pglite'
import { eq } from 'drizzle-orm'
import { drizzle } from 'drizzle-orm/pglite'
import { migrate } from 'drizzle-orm/pglite/migrator'
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { createAdminUser } from '@/lib/auth/admin-users'
import { createAuth } from '@/lib/auth/core'
import type { Database } from '@/lib/db/client'
import * as schema from '@/lib/db/schema'
import { seedDatabase } from '@/lib/db/seed'
import { INITIAL_SETTINGS } from '@/lib/db/seed-data'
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

import { getAdminSettings, updateAdminSettings } from '@/lib/db/queries/admin-settings'

beforeAll(async () => {
  process.env.DATABASE_URL ??= 'postgres://postgres:postgres@127.0.0.1:5433/postgres'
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

describe('admin-settings & changement de mot de passe (intégration PGlite)', () => {
  it('refuse getAdminSettings et updateAdminSettings sans session admin', async () => {
    mockRequireAdmin.mockRejectedValue(new UnauthorizedError())
    await expect(getAdminSettings()).rejects.toBeInstanceOf(UnauthorizedError)
    await expect(updateAdminSettings(INITIAL_SETTINGS)).rejects.toBeInstanceOf(UnauthorizedError)

    mockRequireAdmin.mockRejectedValue(new AppError('FORBIDDEN', 'Accès refusé.'))
    await expect(getAdminSettings()).rejects.toMatchObject({ code: 'FORBIDDEN' })
    await expect(updateAdminSettings(INITIAL_SETTINGS)).rejects.toMatchObject({ code: 'FORBIDDEN' })
  })

  it('lit et met à jour les paramètres publics en base tout en préservant les valeurs non modifiées', async () => {
    mockRequireAdmin.mockResolvedValue({
      user: { id: 'a1', email: 'admin@leenaglow.test', name: 'Leena', role: 'admin' },
      sessionId: 's1',
      expiresAt: new Date(Date.now() + 60_000),
    })

    const initial = await getAdminSettings()
    expect(initial?.contactEmail).toBe(INITIAL_SETTINGS.contactEmail)

    const updated = await updateAdminSettings({
      ...INITIAL_SETTINGS,
      contactEmail: 'nouveau@leenaglow.com',
      heroTagline: 'Nouvelle accroche UGC beauté',
      availabilityLabel: 'Disponible en décembre',
    })

    expect(updated.contactEmail).toBe('nouveau@leenaglow.com')
    expect(updated.heroTagline).toBe('Nouvelle accroche UGC beauté')
    expect(updated.availabilityLabel).toBe('Disponible en décembre')
    expect(updated.instagramHandle).toBe(INITIAL_SETTINGS.instagramHandle)

    const reread = await getAdminSettings()
    expect(reread?.contactEmail).toBe('nouveau@leenaglow.com')
  })

  it('changePassword vérifie le mot de passe actuel, révoque les autres sessions et garde la session courante', async () => {
    const email = 'admin-pwd@leenaglow.test'
    const initialPassword = 'InitialPassword!2026'
    const newPassword = 'UpdatedPassword!2026'

    await createAdminUser(db, { email, name: 'Leena', password: initialPassword })

    const auth = createAuth(db, { baseURL: 'http://127.0.0.1:3000' })

    // Session 1 (autre appareil)
    const signIn1 = await auth.api.signInEmail({
      body: { email, password: initialPassword },
      asResponse: true,
    })
    expect(signIn1.status).toBe(200)
    const cookie1 = signIn1.headers.get('set-cookie')?.split(';')[0] ?? ''
    expect(cookie1).toContain('better-auth.session_token=')

    // Session 2 (session courante qui effectue le changement)
    const signIn2 = await auth.api.signInEmail({
      body: { email, password: initialPassword },
      asResponse: true,
    })
    expect(signIn2.status).toBe(200)
    const cookie2 = signIn2.headers.get('set-cookie')?.split(';')[0] ?? ''

    // 1. Ancien mot de passe incorrect -> refusé
    await expect(
      auth.api.changePassword({
        body: {
          currentPassword: 'WrongCurrentPassword!2026',
          newPassword,
          revokeOtherSessions: true,
        },
        headers: new Headers({ cookie: cookie2 }),
      }),
    ).rejects.toThrow()

    // 2. Changement valide -> succès (Better Auth émet un nouveau cookie de session)
    const changeRes = await auth.api.changePassword({
      body: {
        currentPassword: initialPassword,
        newPassword,
        revokeOtherSessions: true,
      },
      headers: new Headers({ cookie: cookie2 }),
      asResponse: true,
    })
    expect(changeRes.status).toBe(200)
    const rotatedCookie2 = changeRes.headers.get('set-cookie')?.split(';')[0] ?? ''
    expect(rotatedCookie2).toContain('better-auth.session_token=')

    // 3. Session 1 (autre appareil) est révoquée
    const session1After = await auth.api.getSession({
      headers: new Headers({ cookie: cookie1 }),
    })
    expect(session1After).toBeNull()

    // 4. Session 2 (courante, avec le cookie renouvelé) reste valide
    const session2After = await auth.api.getSession({
      headers: new Headers({ cookie: rotatedCookie2 }),
    })
    expect(session2After?.user.email).toBe(email)

    // 5. Ancien mot de passe refusé à la connexion
    await expect(
      auth.api.signInEmail({
        body: { email, password: initialPassword },
      }),
    ).rejects.toThrow()

    // 6. Nouveau mot de passe accepté à la connexion
    const signInNew = await auth.api.signInEmail({
      body: { email, password: newPassword },
    })
    expect(signInNew.user.email).toBe(email)

    // Vérification qu'aucun mot de passe en clair n'est stocké en base
    const [acc] = await db.select().from(schema.account).where(eq(schema.account.userId, signInNew.user.id))
    expect(acc?.password).toBeTruthy()
    expect(acc?.password).not.toBe(newPassword)
    expect(acc?.password).not.toBe(initialPassword)
  })
})
