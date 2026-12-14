import { z } from 'zod'

/**
 * Briques de validation réutilisables. Elles acceptent les valeurs telles
 * qu'elles arrivent d'un formulaire (chaînes) et produisent des types propres.
 */

/** Plafond de sécurité pour les compteurs (colonne PostgreSQL integer). */
export const MAX_COUNT = 2_000_000_000

const emptyToUndefined = (v: unknown) =>
  v === null || v === undefined || (typeof v === 'string' && v.trim() === '') ? undefined : v
const trimString = (v: unknown) => (typeof v === 'string' ? v.trim() : v)

/** Compteur obligatoire : entier ≥ 0. Les espaces (« 22 300 ») sont tolérés. */
export const countField = (label: string) =>
  z.preprocess(
    // Une chaîne vide ne doit JAMAIS devenir 0 (Number('') === 0) : elle devient « manquante ».
    (v) => {
      if (typeof v !== 'string') return v
      const compact = v.replace(/[\s  ]/g, '')
      return compact === '' ? undefined : compact
    },
    z.coerce
      .number({ error: `${label} est obligatoire.` })
      .refine((n) => Number.isFinite(n), `${label} : saisissez un nombre.`)
      .refine((n) => Number.isInteger(n), `${label} : saisissez un nombre entier, sans virgule.`)
      .refine((n) => n >= 0, `${label} ne peut pas être négatif.`)
      .refine((n) => n <= MAX_COUNT, `${label} : valeur trop grande.`),
  )

/** Compteur facultatif : vide → null. */
export const optionalCountField = (label: string) =>
  z.preprocess(
    (v) => (v === null ? undefined : typeof v === 'string' && v.trim() === '' ? undefined : v),
    countField(label).optional(),
  ).transform((v) => v ?? null)

/** Texte obligatoire, nettoyé des espaces en bordure. */
export const requiredText = (label: string, max: number) =>
  z.preprocess(
    trimString,
    z
      .string({ error: `${label} est obligatoire.` })
      .min(1, `${label} est obligatoire.`)
      .max(max, `${label} : ${max} caractères maximum.`),
  )

/** Texte facultatif : vide → null. */
export const optionalText = (label: string, max: number) =>
  z
    .preprocess((v) => emptyToUndefined(trimString(v)), z.string().max(max, `${label} : ${max} caractères maximum.`).optional())
    .transform((v) => v ?? null)

/** URL https obligatoire. */
export const httpsUrl = (label: string) =>
  z.preprocess(
    trimString,
    z.url({ protocol: /^https$/, error: `${label} : saisissez une adresse complète commençant par https://` }).max(2048),
  )

/** URL https facultative : vide → null. */
export const optionalHttpsUrl = (label: string) =>
  z.preprocess(emptyToUndefined, httpsUrl(label).optional()).transform((v) => v ?? null)

/** Case à cocher HTML : « on » / « true » / true → true ; absent → false. */
export const checkbox = z.preprocess((v) => v === true || v === 'on' || v === 'true' || v === '1', z.boolean())

/** Ordre d'affichage : entier, vide → 0. */
export const displayOrder = z.preprocess(
  (v) => (v === undefined || v === null || (typeof v === 'string' && v.trim() === '') ? 0 : v),
  z.coerce.number().int('Ordre : nombre entier.').min(0, 'Ordre : nombre positif.').max(1_000_000),
)

/** Date facultative au format AAAA-MM-JJ (champ <input type="date">). */
export const optionalIsoDate = (label: string) =>
  z
    .preprocess(
      emptyToUndefined,
      z.iso
        .date({ error: `${label} : date invalide.` })
        .refine((d) => d >= '2000-01-01' && d <= '2100-12-31', `${label} : date hors limites.`)
        .optional(),
    )
    .transform((v) => v ?? null)
