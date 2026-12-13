import 'server-only'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { cache } from 'react'
import { AppError, UnauthorizedError } from '../errors'
import { getAuth } from './auth'
import { ADMIN_ROLE } from './core'

export type AdminUser = {
  id: string
  email: string
  name: string
  role: typeof ADMIN_ROLE
}

export type AdminSession = {
  user: AdminUser
  sessionId: string
  expiresAt: Date
}

type RawSession = {
  user?: {
    id?: unknown
    email?: unknown
    name?: unknown
    role?: unknown
  } | null
  session?: {
    id?: unknown
    expiresAt?: unknown
  } | null
} | null

/**
 * Validation pure de la session et du rôle `admin` (testable sans requête HTTP).
 */
export function resolveAdminSession(raw: RawSession): AdminSession | null {
  if (!raw?.user || !raw.session) return null
  if (raw.user.role !== ADMIN_ROLE) return null
  if (typeof raw.user.id !== 'string' || typeof raw.user.email !== 'string') return null
  if (typeof raw.session.id !== 'string') return null
  const expiresAt = raw.session.expiresAt instanceof Date ? raw.session.expiresAt : new Date(String(raw.session.expiresAt))
  if (Number.isNaN(expiresAt.getTime()) || expiresAt.getTime() <= Date.now()) return null

  return {
    user: {
      id: raw.user.id,
      email: raw.user.email,
      name: typeof raw.user.name === 'string' ? raw.user.name : raw.user.email,
      role: ADMIN_ROLE,
    },
    sessionId: raw.session.id,
    expiresAt,
  }
}

/**
 * Lit et vérifie la session en base pour la requête courante (mémoïsée par requête).
 * Ne doit jamais être appelée à l'intérieur d'un `'use cache'`.
 */
export const getAdminSession = cache(async (): Promise<AdminSession | null> => {
  const hdrs = await headers()
  const raw = await getAuth().api.getSession({ headers: hdrs })
  return resolveAdminSession(raw)
})

/**
 * Garde serveur pour les Server Actions, routes API et fonctions d'accès aux données :
 * lève UnauthorizedError ou AppError('FORBIDDEN') si la session ou le rôle `admin` manque.
 */
export async function requireAdmin(): Promise<AdminSession> {
  const hdrs = await headers()
  const raw = await getAuth().api.getSession({ headers: hdrs })
  if (!raw?.user || !raw.session) {
    throw new UnauthorizedError()
  }
  if (raw.user.role !== ADMIN_ROLE) {
    throw new AppError('FORBIDDEN', 'Accès réservé à l’administratrice.')
  }
  const resolved = resolveAdminSession(raw)
  if (!resolved) {
    throw new UnauthorizedError()
  }
  return resolved
}

/**
 * Garde serveur pour les layouts et pages `/admin/(protected)` :
 * redirige vers `/admin/login` si la session est absente, expirée ou sans rôle `admin`.
 */
export async function requireAdminOrRedirect(): Promise<AdminSession> {
  const session = await getAdminSession()
  if (!session) {
    redirect('/admin/login')
  }
  return session
}
