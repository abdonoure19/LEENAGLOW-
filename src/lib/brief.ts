import { z } from 'zod'

/**
 * Générateur de brief (cahier §5.8). Logique pure, partagée entre le
 * formulaire (navigateur) et les tests. Aucune donnée n'est envoyée à un
 * serveur : le visiteur envoie lui-même le message par WhatsApp ou email.
 */

export const BRIEF_CONTENT_TYPES = ['Photos UGC', 'Vidéo avec voix off', 'Vidéo sans voix off', 'Unboxing'] as const
export const BRIEF_CATEGORIES = ['Skincare', 'Maquillage', 'Cheveux', 'Hygiène', 'Autre'] as const
export const BRIEF_PLATFORMS = [
  'Instagram',
  'TikTok',
  'Instagram + TikTok',
  'Publicité (Meta / TikTok Ads)',
  'Site web',
] as const

export const BRIEF_QUANTITY_MIN = 1
export const BRIEF_QUANTITY_MAX = 30

export type BriefInput = {
  brand: string
  contactName: string
  contentTypes: string[]
  quantity: number
  category: string
  platform: string
  deliveryDate: string
  note: string
}

/** Date du jour en Algérie, au format AAAA-MM-JJ. */
export function todayInAlgiers(now: Date = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Algiers' }).format(now)
}

export function briefSchema(today: string) {
  return z.object({
    brand: z.string().trim().min(1, 'Indiquez le nom de votre marque.').max(80, '80 caractères maximum.'),
    contactName: z.string().trim().max(80, '80 caractères maximum.'),
    contentTypes: z
      .array(z.enum(BRIEF_CONTENT_TYPES))
      .min(1, 'Choisissez au moins un type de contenu.'),
    quantity: z
      .number()
      .int()
      .min(BRIEF_QUANTITY_MIN, `Au moins ${BRIEF_QUANTITY_MIN} contenu.`)
      .max(BRIEF_QUANTITY_MAX, `${BRIEF_QUANTITY_MAX} contenus maximum par brief.`),
    category: z.enum(BRIEF_CATEGORIES, { error: 'Choisissez une catégorie.' }),
    platform: z.enum(BRIEF_PLATFORMS, { error: 'Choisissez une plateforme.' }),
    deliveryDate: z
      .string()
      .refine((d) => d === '' || /^\d{4}-\d{2}-\d{2}$/.test(d), 'Date invalide.')
      .refine((d) => d === '' || d >= today, 'Choisissez une date à venir.'),
    note: z.string().trim().max(1000, '1000 caractères maximum.'),
  })
}

export type BriefErrors = Partial<Record<keyof BriefInput, string>>

export function validateBrief(input: BriefInput, today: string = todayInAlgiers()): BriefErrors {
  const result = briefSchema(today).safeParse(input)
  if (result.success) return {}
  const errors: BriefErrors = {}
  for (const issue of result.error.issues) {
    const key = issue.path[0] as keyof BriefInput
    errors[key] ??= issue.message
  }
  return errors
}

function formatDeliveryDate(iso: string): string {
  if (!iso) return 'à définir'
  const d = new Date(`${iso}T12:00:00Z`)
  return Number.isNaN(d.getTime())
    ? 'à définir'
    : new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(d)
}

/** Texte récapitulatif, identique dans l'aperçu, WhatsApp, l'email et la copie. */
export function buildBriefMessage(input: BriefInput): string {
  const lines = [
    'Bonjour Leena,',
    '',
    `Marque : ${input.brand.trim() || '—'}`,
    `Contact : ${input.contactName.trim() || '—'}`,
    `Contenus : ${input.contentTypes.join(', ') || '—'}`,
    `Quantité : ${input.quantity} contenu${input.quantity > 1 ? 's' : ''}`,
    `Catégorie : ${input.category}`,
    `Plateforme : ${input.platform}`,
    `Livraison souhaitée : ${formatDeliveryDate(input.deliveryDate)}`,
  ]
  const note = input.note.trim()
  if (note) lines.push('', note)
  return lines.join('\n')
}

/** Lien WhatsApp « click to chat ». Le numéro est au format international sans « + ». */
export function buildWhatsAppUrl(whatsappNumber: string, message?: string): string {
  const number = whatsappNumber.replace(/\D/g, '')
  return `https://wa.me/${number}${message ? `?text=${encodeURIComponent(message)}` : ''}`
}

export function buildMailtoUrl(email: string, brand: string, message: string): string {
  const subject = `Collaboration UGC – ${brand.trim() || 'nouvelle marque'}`
  return `mailto:${email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(message)}`
}

export function clampQuantity(value: number): number {
  if (!Number.isFinite(value)) return BRIEF_QUANTITY_MIN
  return Math.max(BRIEF_QUANTITY_MIN, Math.min(BRIEF_QUANTITY_MAX, Math.round(value)))
}
