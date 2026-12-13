import { z } from 'zod'

/**
 * Variables d'environnement côté serveur, validées une seule fois.
 * Ce module ne doit jamais être importé par un composant client :
 * aucune de ces valeurs n'est préfixée NEXT_PUBLIC_.
 */
const schema = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    DATABASE_URL: z
      .string({ error: 'DATABASE_URL est obligatoire.' })
      .min(1, 'DATABASE_URL est obligatoire.')
      .refine((v) => /^postgres(ql)?:\/\//.test(v), {
        message: 'DATABASE_URL doit commencer par postgres:// ou postgresql://',
      }),
    DATABASE_MAX_CONNECTIONS: z.coerce.number().int().min(1).max(50).default(5),
    SITE_URL: z
      .url({ protocol: /^https?$/, error: 'SITE_URL doit être une URL http(s) valide.' })
      .transform((v) => v.replace(/\/+$/, ''))
      .optional(),
    BETTER_AUTH_SECRET: z
      .string()
      .min(32, 'BETTER_AUTH_SECRET doit contenir au moins 32 caractères.')
      .optional(),
    RATE_LIMIT_IP_HEADER: z
      .string()
      .regex(/^[a-z0-9-]+$/i, 'RATE_LIMIT_IP_HEADER invalide.')
      .optional(),
    TRUSTED_PROXY_IPS: z.string().optional(),
  })
  .superRefine((env, ctx) => {
    if (env.NODE_ENV === 'production' && !env.SITE_URL) {
      ctx.addIssue({ code: 'custom', path: ['SITE_URL'], message: 'SITE_URL est obligatoire en production.' })
    }
    if (env.NODE_ENV === 'production' && !env.BETTER_AUTH_SECRET) {
      ctx.addIssue({
        code: 'custom',
        path: ['BETTER_AUTH_SECRET'],
        message: 'BETTER_AUTH_SECRET est obligatoire en production (32 caractères minimum).',
      })
    }
  })

export type Env = z.infer<typeof schema>

export function parseEnv(source: Record<string, string | undefined>): Env {
  const result = schema.safeParse(source)
  if (!result.success) {
    // On liste les variables fautives, jamais leurs valeurs (qui peuvent être des secrets).
    const details = result.error.issues
      .map((issue) => `  - ${issue.path.join('.') || '(racine)'} : ${issue.message}`)
      .join('\n')
    throw new Error(`Configuration invalide :\n${details}`)
  }
  return result.data
}

let cached: Env | undefined

export function getEnv(): Env {
  cached ??= parseEnv(process.env)
  return cached
}

export function getSiteUrl(): string {
  return getEnv().SITE_URL ?? 'http://localhost:3000'
}
