import { z } from 'zod'
import {
  CATEGORIES,
  CONTENT_TYPES,
  PLATFORMS,
  PLATFORM_BY_CONTENT_TYPE,
  PLATFORM_HOSTS,
  type Platform,
} from '../domain'
import { SLUG_MAX_LENGTH, SLUG_PATTERN } from '../slug'
import {
  checkbox,
  countField,
  displayOrder,
  httpsUrl,
  optionalCountField,
  optionalHttpsUrl,
  optionalIsoDate,
  optionalText,
  requiredText,
} from './fields'

/** Statistiques (cahier §7.5) — saisie manuelle par Leena. */
export const statisticsInputSchema = z.object({
  instagramFollowers: countField('Abonnés Instagram'),
  instagramFollowing: optionalCountField('Abonnements Instagram'),
  tiktokFollowers: countField('Abonnés TikTok'),
  tiktokLikes: countField("J'aime TikTok"),
  mostViewedVideo: countField('Vues de la vidéo la plus vue'),
})
export type StatisticsInput = z.infer<typeof statisticsInputSchema>

export const slugField = z.preprocess(
  (v) => (typeof v === 'string' ? v.trim().toLowerCase() : v),
  z
    .string({ error: "L'adresse de la page est obligatoire." })
    .min(1, "L'adresse de la page est obligatoire.")
    .max(SLUG_MAX_LENGTH, `Adresse : ${SLUG_MAX_LENGTH} caractères maximum.`)
    .regex(SLUG_PATTERN, 'Adresse : lettres minuscules, chiffres et tirets uniquement (ex. bissane-lab).'),
)

/** URL de média interne (/api/media/...) ou https:// facultative. */
export const optionalMediaUrlSchema = z
  .preprocess(
    (v) => (typeof v === 'string' && v.trim() === '' ? null : typeof v === 'string' ? v.trim() : v),
    z
      .string()
      .max(512)
      .refine(
        (v) =>
          /^\/api\/media\/(brands|thumbnails|photos)\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.webp$/.test(
            v,
          ) || /^https:\/\//.test(v),
        'URL de média invalide.',
      )
      .nullable(),
  )
  .default(null)

/** Marque partenaire (cahier §7.6). */
export const brandInputSchema = z.object({
  name: requiredText('Le nom de la marque', 80),
  slug: slugField,
  description: optionalText('Description', 600),
  category: optionalText('Catégorie', 60),
  displayOrder,
  isActive: checkbox,
})
export type BrandInput = z.infer<typeof brandInputSchema>

export const brandSaveSchema = brandInputSchema.extend({
  logoUrl: optionalMediaUrlSchema,
})
export type BrandSaveInput = z.infer<typeof brandSaveSchema>

export const reorderIdsSchema = z
  .array(z.uuid('Identifiant invalide.'))
  .min(1, 'Liste vide.')
  .max(500)
  .refine((ids) => new Set(ids).size === ids.length, 'Identifiants en double.')

export const deleteBrandSchema = z.object({
  id: z.uuid('Marque invalide.'),
  mode: z.enum(['deactivate', 'detach', 'delete']),
  confirmName: z.string().trim().optional(),
})
export type DeleteBrandInput = z.infer<typeof deleteBrandSchema>

function hostMatches(url: string, platform: Exclude<Platform, 'other'>): boolean {
  try {
    return PLATFORM_HOSTS[platform].includes(new URL(url).hostname.toLowerCase())
  } catch {
    return false
  }
}

const portfolioItemFields = {
  brandId: z
    .preprocess((v) => (v === '' || v === 'none' ? null : v), z.uuid('Marque invalide.').nullable())
    .default(null),
  title: requiredText('Le titre', 120),
  description: optionalText('Description', 1000),
  contentType: z.enum(CONTENT_TYPES, { error: 'Choisissez un type de contenu.' }),
  platform: z.enum(PLATFORMS, { error: 'Choisissez une plateforme.' }),
  externalUrl: optionalHttpsUrl('Lien de la publication'),
  category: z.enum(CATEGORIES, { error: 'Choisissez une catégorie.' }),
  publicationDate: optionalIsoDate('Date de publication'),
  displayOrder,
  isPublished: checkbox,
  showInGeneralPortfolio: checkbox,
}

function validatePortfolioItemRules(
  item: {
    contentType: (typeof CONTENT_TYPES)[number]
    platform: Platform
    externalUrl: string | null
    isPublished: boolean
  },
  ctx: z.RefinementCtx,
) {
  const expected = PLATFORM_BY_CONTENT_TYPE[item.contentType]
  if (expected && item.platform !== expected) {
    ctx.addIssue({ code: 'custom', path: ['platform'], message: 'La plateforme ne correspond pas au type de contenu.' })
  }
  if (item.externalUrl && item.platform !== 'other' && !hostMatches(item.externalUrl, item.platform)) {
    ctx.addIssue({
      code: 'custom',
      path: ['externalUrl'],
      message: `Le lien doit pointer vers ${item.platform === 'instagram' ? 'instagram.com' : 'tiktok.com'}.`,
    })
  }
  // Un contenu publié doit pouvoir être consulté : lien obligatoire,
  // sauf pour une photo UGC qui peut être montrée par sa seule image.
  if (item.isPublished && !item.externalUrl && item.contentType !== 'ugc_photo') {
    ctx.addIssue({ code: 'custom', path: ['externalUrl'], message: 'Ajoutez le lien de la publication avant de publier.' })
  }
}

/** Contenu / réalisation (cahier §7.7). La miniature est gérée séparément (upload). */
export const portfolioItemInputSchema = z.object(portfolioItemFields).superRefine(validatePortfolioItemRules)
export type PortfolioItemInput = z.infer<typeof portfolioItemInputSchema>

export const portfolioItemSaveSchema = z
  .object({
    ...portfolioItemFields,
    thumbnailUrl: optionalMediaUrlSchema,
  })
  .superRefine(validatePortfolioItemRules)
export type PortfolioItemSaveInput = z.infer<typeof portfolioItemSaveSchema>

/** Paramètres publics (cahier §8.5). */
export const settingsInputSchema = z
  .object({
    contactEmail: z.preprocess(
      (v) => (typeof v === 'string' ? v.trim() : v),
      z.email({ error: 'Adresse email invalide.' }).max(254),
    ),
    contactPhone: z.preprocess(
      (v) => (typeof v === 'string' ? v.trim() : v),
      z
        .string()
        .regex(/^\+?[0-9][0-9 ]{6,22}$/, 'Téléphone : chiffres et espaces, indicatif facultatif (ex. +213 674 13 31 75).'),
    ),
    whatsappNumber: z.preprocess(
      (v) => (typeof v === 'string' ? v.replace(/[\s+]/g, '') : v),
      z.string().regex(/^[1-9][0-9]{7,14}$/, 'WhatsApp : numéro international sans le +, ex. 213674133175.'),
    ),
    instagramUrl: httpsUrl('Lien Instagram'),
    instagramHandle: requiredText('Identifiant Instagram', 60),
    tiktokUrl: httpsUrl('Lien TikTok'),
    tiktokHandle: requiredText('Identifiant TikTok', 60),
    heroTagline: optionalText("Accroche de l'accueil", 160),
    availabilityLabel: optionalText('Mention de disponibilité', 60),
  })
  .superRefine((s, ctx) => {
    if (!hostMatches(s.instagramUrl, 'instagram')) {
      ctx.addIssue({ code: 'custom', path: ['instagramUrl'], message: 'Le lien doit pointer vers instagram.com.' })
    }
    if (!hostMatches(s.tiktokUrl, 'tiktok')) {
      ctx.addIssue({ code: 'custom', path: ['tiktokUrl'], message: 'Le lien doit pointer vers tiktok.com.' })
    }
  })
export type SettingsInput = z.infer<typeof settingsInputSchema>

/** Changement de mot de passe administrateur (cahier §13 / D-3). */
export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Veuillez saisir votre mot de passe actuel.').max(128, 'Mot de passe trop long.'),
    newPassword: z
      .string()
      .min(12, 'Le nouveau mot de passe doit contenir au moins 12 caractères.')
      .max(128, 'Le nouveau mot de passe ne doit pas dépasser 128 caractères.'),
    confirmPassword: z.string().min(1, 'Veuillez confirmer le nouveau mot de passe.').max(128, 'Mot de passe trop long.'),
  })
  .superRefine((data, ctx) => {
    if (data.newPassword !== data.confirmPassword) {
      ctx.addIssue({
        code: 'custom',
        path: ['confirmPassword'],
        message: 'La confirmation ne correspond pas au nouveau mot de passe.',
      })
    }
    if (data.newPassword === data.currentPassword) {
      ctx.addIssue({
        code: 'custom',
        path: ['newPassword'],
        message: 'Le nouveau mot de passe doit être différent de l’actuel.',
      })
    }
  })
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>
