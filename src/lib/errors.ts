import { z } from 'zod'
import { logger } from './logger'

/**
 * Gestion centralisée des erreurs.
 * Règle : le visiteur ou Leena ne voient qu'un message clair en français,
 * jamais un détail technique (requête SQL, pile d'appels, secret).
 * Le détail est journalisé côté serveur.
 */

export type ErrorCode = 'VALIDATION' | 'NOT_FOUND' | 'UNAUTHORIZED' | 'FORBIDDEN' | 'CONFLICT' | 'RATE_LIMITED' | 'INTERNAL'

export class AppError extends Error {
  constructor(
    readonly code: ErrorCode,
    /** Message affichable tel quel à l'utilisateur. */
    readonly publicMessage: string,
    options?: { cause?: unknown },
  ) {
    super(publicMessage, options)
    this.name = 'AppError'
  }
}

export class NotFoundError extends AppError {
  constructor(message = 'Élément introuvable.') {
    super('NOT_FOUND', message)
  }
}

export class UnauthorizedError extends AppError {
  constructor(message = 'Veuillez vous connecter.') {
    super('UNAUTHORIZED', message)
  }
}

export class ConflictError extends AppError {
  constructor(message: string) {
    super('CONFLICT', message)
  }
}

export type FieldErrors = Record<string, string[]>

export type ActionResult<T = void> =
  | { ok: true; data: T }
  | { ok: false; code: ErrorCode; message: string; fieldErrors?: FieldErrors }

export const GENERIC_ERROR_MESSAGE = 'Une erreur inattendue est survenue. Réessayez dans un instant.'

/** Regroupe les erreurs Zod par champ, pour les afficher sous chaque champ de formulaire. */
export function toFieldErrors(error: z.ZodError): FieldErrors {
  const out: FieldErrors = {}
  for (const issue of error.issues) {
    const key = issue.path.length ? issue.path.join('.') : '_form'
    ;(out[key] ??= []).push(issue.message)
  }
  return out
}

/** Code d'erreur PostgreSQL éventuel (y compris enveloppé par l'ORM dans `cause`). */
function pgErrorCode(error: unknown): string | undefined {
  for (let e: unknown = error, depth = 0; e && typeof e === 'object' && depth < 4; depth++) {
    const code = (e as { code?: unknown }).code
    if (typeof code === 'string' && /^[0-9A-Z]{5}$/.test(code)) return code
    e = (e as { cause?: unknown }).cause
  }
  return undefined
}

/** Convertit n'importe quelle erreur en résultat sûr à renvoyer au client. */
export function toActionError(error: unknown, context: string): Extract<ActionResult, { ok: false }> {
  if (error instanceof z.ZodError) {
    return { ok: false, code: 'VALIDATION', message: 'Certains champs sont invalides.', fieldErrors: toFieldErrors(error) }
  }
  if (error instanceof AppError) {
    return { ok: false, code: error.code, message: error.publicMessage }
  }
  const pgCode = pgErrorCode(error)
  if (pgCode === '23505') {
    return { ok: false, code: 'CONFLICT', message: 'Cette valeur est déjà utilisée.' }
  }
  if (pgCode === '23001' || pgCode === '23503') {
    return { ok: false, code: 'CONFLICT', message: 'Cet élément est encore lié à d’autres contenus.' }
  }
  logger.error(context, error)
  return { ok: false, code: 'INTERNAL', message: GENERIC_ERROR_MESSAGE }
}

/** Exécute une opération serveur et renvoie toujours un ActionResult, sans laisser fuiter d'exception. */
export async function runAction<T>(context: string, fn: () => Promise<T>): Promise<ActionResult<T>> {
  try {
    return { ok: true, data: await fn() }
  } catch (error) {
    return toActionError(error, context)
  }
}
