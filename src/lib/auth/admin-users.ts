import { randomUUID } from 'node:crypto'
import { hashPassword } from 'better-auth/crypto'
import { and, eq } from 'drizzle-orm'
import { z } from 'zod'
import type { Database } from '../db/client'
import { account, session, user } from '../db/schema'
import { ConflictError, NotFoundError } from '../errors'
import { ADMIN_ROLE, PASSWORD_MAX_LENGTH, PASSWORD_MIN_LENGTH } from './core'

export const adminEmailSchema = z
  .string({ error: 'L’adresse email est obligatoire.' })
  .trim()
  .toLowerCase()
  .email('Adresse email invalide.')

export const adminPasswordSchema = z
  .string({ error: 'Le mot de passe est obligatoire.' })
  .min(PASSWORD_MIN_LENGTH, `Le mot de passe doit contenir au moins ${PASSWORD_MIN_LENGTH} caractères.`)
  .max(PASSWORD_MAX_LENGTH, `Le mot de passe ne doit pas dépasser ${PASSWORD_MAX_LENGTH} caractères.`)

export async function createAdminUser(
  db: Database,
  input: { email: string; name?: string; password: string },
): Promise<{ id: string; email: string; name: string; role: typeof ADMIN_ROLE }> {
  const email = adminEmailSchema.parse(input.email)
  const password = adminPasswordSchema.parse(input.password)
  const name = input.name?.trim() || 'Leena'

  const [existing] = await db.select({ id: user.id }).from(user).where(eq(user.email, email)).limit(1)
  if (existing) {
    throw new ConflictError('Un compte existe déjà avec cette adresse email.')
  }

  const passwordHash = await hashPassword(password)
  const userId = randomUUID()

  await db.transaction(async (tx) => {
    await tx.insert(user).values({
      id: userId,
      email,
      name,
      emailVerified: true,
      role: ADMIN_ROLE,
    })
    await tx.insert(account).values({
      id: randomUUID(),
      accountId: userId,
      providerId: 'credential',
      userId,
      password: passwordHash,
    })
  })

  return { id: userId, email, name, role: ADMIN_ROLE }
}

export async function resetAdminPassword(
  db: Database,
  input: { email: string; password: string },
): Promise<{ userId: string; email: string }> {
  const email = adminEmailSchema.parse(input.email)
  const password = adminPasswordSchema.parse(input.password)

  const [existing] = await db
    .select({ id: user.id, email: user.email })
    .from(user)
    .where(eq(user.email, email))
    .limit(1)
  if (!existing) {
    throw new NotFoundError('Aucun compte trouvé pour cette adresse email.')
  }

  const passwordHash = await hashPassword(password)

  await db.transaction(async (tx) => {
    const updated = await tx
      .update(account)
      .set({ password: passwordHash })
      .where(and(eq(account.userId, existing.id), eq(account.providerId, 'credential')))
      .returning({ id: account.id })

    if (updated.length === 0) {
      await tx.insert(account).values({
        id: randomUUID(),
        accountId: existing.id,
        providerId: 'credential',
        userId: existing.id,
        password: passwordHash,
      })
    }

    // Révoque toutes les sessions actives lors d'une réinitialisation du mot de passe.
    await tx.delete(session).where(eq(session.userId, existing.id))
  })

  return { userId: existing.id, email: existing.email }
}
