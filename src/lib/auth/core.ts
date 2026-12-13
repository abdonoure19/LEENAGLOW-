import { randomBytes } from 'node:crypto'
import { betterAuth } from 'better-auth'
import { drizzleAdapter } from 'better-auth/adapters/drizzle'
import { nextCookies } from 'better-auth/next-js'
import type { Database } from '../db/client'
import * as schema from '../db/schema'
import { getEnv, getSiteUrl } from '../env'

export const ADMIN_ROLE = 'admin' as const
export const PASSWORD_MIN_LENGTH = 12
export const PASSWORD_MAX_LENGTH = 128

const globalForAuthSecret = globalThis as unknown as { __leenaglowDevAuthSecret?: string }

function resolveAuthSecret(): string {
  const configured = getEnv().BETTER_AUTH_SECRET
  if (configured) return configured
  // En développement/test local uniquement : secret éphémère par processus,
  // jamais de valeur statique dans le dépôt. En production, env.ts l'exige.
  globalForAuthSecret.__leenaglowDevAuthSecret ??= randomBytes(32).toString('hex')
  return globalForAuthSecret.__leenaglowDevAuthSecret
}

function resolveIpConfig() {
  const env = getEnv()
  const trustedProxies = env.TRUSTED_PROXY_IPS
    ? env.TRUSTED_PROXY_IPS.split(',')
        .map((s) => s.trim())
        .filter(Boolean)
    : undefined

  // Ne jamais faire confiance aux en-têtes X-Forwarded-For par défaut :
  // en production, utiliser uniquement l'en-tête explicitement injecté par le proxy
  // (ex. x-real-ip, cf-connecting-ip). En dev/test, aucun en-tête client n'est lu.
  const ipAddressHeaders =
    env.NODE_ENV === 'production' && env.RATE_LIMIT_IP_HEADER ? [env.RATE_LIMIT_IP_HEADER] : []

  return {
    ipAddressHeaders,
    ...(trustedProxies && trustedProxies.length > 0 ? { trustedProxies } : {}),
  }
}

export function createAuth(db: Database, options?: { baseURL?: string }) {
  const env = getEnv()
  const baseURL = options?.baseURL ?? getSiteUrl()

  return betterAuth({
    appName: 'LeenaGlow',
    baseURL,
    secret: resolveAuthSecret(),
    telemetry: { enabled: false },
    database: drizzleAdapter(db, {
      provider: 'pg',
      schema,
    }),
    emailAndPassword: {
      enabled: true,
      disableSignUp: true,
      minPasswordLength: PASSWORD_MIN_LENGTH,
      maxPasswordLength: PASSWORD_MAX_LENGTH,
    },
    user: {
      additionalFields: {
        role: {
          type: 'string',
          required: true,
          defaultValue: 'user',
          input: false,
        },
      },
    },
    session: {
      // D-4 : 7 jours, renouvelée chaque jour à l'usage.
      expiresIn: 60 * 60 * 24 * 7,
      updateAge: 60 * 60 * 24,
    },
    rateLimit: {
      // D-5 : 5 tentatives par minute et par IP, compteur persistant en base.
      enabled: true,
      storage: 'database',
      window: 60,
      max: 5,
      customRules: {
        '/sign-in/email': { window: 60, max: 5 },
        '/get-session': false,
      },
    },
    advanced: {
      useSecureCookies: env.NODE_ENV === 'production' && baseURL.startsWith('https://'),
      ipAddress: resolveIpConfig(),
    },
    plugins: [nextCookies()],
  })
}

export type AuthInstance = ReturnType<typeof createAuth>
