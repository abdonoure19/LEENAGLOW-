'use server'

import { APIError } from 'better-auth/api'
import { and, eq, ne } from 'drizzle-orm'
import { updateTag } from 'next/cache'
import { headers } from 'next/headers'
import { getAuth } from '@/lib/auth/auth'
import { requireAdmin } from '@/lib/auth/guard'
import { CACHE_TAGS } from '@/lib/cache-tags'
import { getDb } from '@/lib/db/client'
import { type AdminSettingsRecord, updateAdminSettings } from '@/lib/db/queries/admin-settings'
import { session } from '@/lib/db/schema'
import { type ActionResult, AppError, runAction } from '@/lib/errors'
import { changePasswordSchema, settingsInputSchema } from '@/lib/validation/schemas'

export type ChangePasswordResult = {
  changedAt: string
}

export async function updateSettingsAction(
  _prevState: ActionResult<AdminSettingsRecord> | null,
  formData: FormData,
): Promise<ActionResult<AdminSettingsRecord>> {
  return runAction('updateSettingsAction', async () => {
    await requireAdmin()
    const parsed = settingsInputSchema.parse({
      contactEmail: formData.get('contactEmail') ?? '',
      contactPhone: formData.get('contactPhone') ?? '',
      whatsappNumber: formData.get('whatsappNumber') ?? '',
      instagramUrl: formData.get('instagramUrl') ?? '',
      instagramHandle: formData.get('instagramHandle') ?? '',
      tiktokUrl: formData.get('tiktokUrl') ?? '',
      tiktokHandle: formData.get('tiktokHandle') ?? '',
      heroTagline: formData.get('heroTagline') ?? '',
      availabilityLabel: formData.get('availabilityLabel') ?? '',
    })

    const updated = await updateAdminSettings(parsed)
    updateTag(CACHE_TAGS.settings)
    return updated
  })
}

export async function changePasswordAction(
  _prevState: ActionResult<ChangePasswordResult> | null,
  formData: FormData,
): Promise<ActionResult<ChangePasswordResult>> {
  return runAction('changePasswordAction', async () => {
    const adminSession = await requireAdmin()
    const parsed = changePasswordSchema.parse({
      currentPassword: formData.get('currentPassword') ?? '',
      newPassword: formData.get('newPassword') ?? '',
      confirmPassword: formData.get('confirmPassword') ?? '',
    })

    const hdrs = await headers()
    try {
      // Better Auth vérifie le mot de passe actuel et hache le nouveau.
      // On révoque ensuite explicitement toutes les autres sessions en base
      // tout en conservant le jeton courant pour le re-rendu RSC Next.js.
      await getAuth().api.changePassword({
        body: {
          currentPassword: parsed.currentPassword,
          newPassword: parsed.newPassword,
          revokeOtherSessions: false,
        },
        headers: hdrs,
      })
    } catch (error) {
      if (error instanceof APIError && error.statusCode === 400) {
        throw new AppError('VALIDATION', 'Mot de passe actuel incorrect ou mot de passe invalide.')
      }
      throw error
    }

    await getDb()
      .delete(session)
      .where(and(eq(session.userId, adminSession.user.id), ne(session.id, adminSession.sessionId)))

    return { changedAt: new Date().toISOString() }
  })
}
