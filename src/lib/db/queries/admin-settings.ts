import 'server-only'
import { eq } from 'drizzle-orm'
import { requireAdmin } from '@/lib/auth/guard'
import { settingsInputSchema, type SettingsInput } from '@/lib/validation/schemas'
import { getDb } from '../client'
import { settings } from '../schema'

export type AdminSettingsRecord = {
  contactEmail: string
  contactPhone: string
  whatsappNumber: string
  instagramUrl: string
  instagramHandle: string
  tiktokUrl: string
  tiktokHandle: string
  heroTagline: string | null
  availabilityLabel: string | null
  updatedAt: Date
}

const settingsSelection = {
  contactEmail: settings.contactEmail,
  contactPhone: settings.contactPhone,
  whatsappNumber: settings.whatsappNumber,
  instagramUrl: settings.instagramUrl,
  instagramHandle: settings.instagramHandle,
  tiktokUrl: settings.tiktokUrl,
  tiktokHandle: settings.tiktokHandle,
  heroTagline: settings.heroTagline,
  availabilityLabel: settings.availabilityLabel,
  updatedAt: settings.updatedAt,
}

/**
 * Lit les paramètres publics du site (singleton id = 1).
 * Protégé côté serveur par `requireAdmin()`.
 */
export async function getAdminSettings(): Promise<AdminSettingsRecord | null> {
  await requireAdmin()
  const db = getDb()
  const [row] = await db.select(settingsSelection).from(settings).where(eq(settings.id, 1)).limit(1)
  return row ?? null
}

/**
 * Met à jour les paramètres publics du site (singleton id = 1).
 * Protégé côté serveur par `requireAdmin()`.
 */
export async function updateAdminSettings(input: SettingsInput): Promise<AdminSettingsRecord> {
  await requireAdmin()
  const parsed = settingsInputSchema.parse(input)
  const db = getDb()
  const now = new Date()

  const [updated] = await db
    .insert(settings)
    .values({
      id: 1,
      ...parsed,
      updatedAt: now,
    })
    .onConflictDoUpdate({
      target: settings.id,
      set: {
        ...parsed,
        updatedAt: now,
      },
    })
    .returning(settingsSelection)

  if (!updated) {
    throw new Error('Échec de la mise à jour des paramètres.')
  }

  return updated
}
