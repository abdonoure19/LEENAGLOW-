'use client'

import { useActionState, useId } from 'react'
import type { AdminSettingsRecord } from '@/lib/db/queries/admin-settings'
import type { ActionResult } from '@/lib/errors'
import { formatDateLong } from '@/lib/format'
import { updateSettingsAction } from './actions'
import styles from './Parametres.module.css'

export function SettingsForm({ initialData }: { initialData: AdminSettingsRecord | null }) {
  const [state, formAction, pending] = useActionState<ActionResult<AdminSettingsRecord> | null, FormData>(
    updateSettingsAction,
    null,
  )

  const current = state?.ok ? state.data : initialData
  const fieldErrors = state && !state.ok ? state.fieldErrors : undefined

  const heroTaglineId = useId()
  const availabilityLabelId = useId()
  const contactEmailId = useId()
  const contactPhoneId = useId()
  const whatsappNumberId = useId()
  const instagramHandleId = useId()
  const instagramUrlId = useId()
  const tiktokHandleId = useId()
  const tiktokUrlId = useId()

  return (
    <section className={styles.card} aria-labelledby="settings-public-heading">
      <h2 id="settings-public-heading" className={styles.sectionHeading}>
        Informations publiques
      </h2>
      <p className={styles.sectionLead}>
        Ces informations sont affichées sur la page d’accueil, le pied de page, le formulaire de brief et le bouton
        WhatsApp.
      </p>

      <form action={formAction} className={styles.form} noValidate>
        {state && !state.ok ? (
          <p className={styles.bannerError} role="alert" aria-live="polite">
            {state.message}
          </p>
        ) : null}

        {state?.ok ? (
          <p className={styles.bannerSuccess} role="status" aria-live="polite">
            Paramètres publics enregistrés et publiés sur le site ({formatDateLong(state.data.updatedAt)}).
          </p>
        ) : null}

        <div>
          <h3 className={styles.groupTitle}>Accueil et disponibilité</h3>
          <div className={styles.fieldsGrid}>
            <div className={`${styles.field} ${styles.fieldFull}`}>
              <label htmlFor={heroTaglineId} className={styles.label}>
                Accroche de l’accueil <span className={styles.optional}>(facultatif)</span>
              </label>
              <input
                id={heroTaglineId}
                name="heroTagline"
                type="text"
                maxLength={160}
                className={styles.input}
                defaultValue={current?.heroTagline ?? ''}
                aria-invalid={fieldErrors?.heroTagline ? 'true' : undefined}
                aria-describedby={fieldErrors?.heroTagline ? `${heroTaglineId}-err` : undefined}
                disabled={pending}
              />
              {fieldErrors?.heroTagline?.[0] ? (
                <p id={`${heroTaglineId}-err`} className={styles.fieldError}>
                  {fieldErrors.heroTagline[0]}
                </p>
              ) : null}
            </div>

            <div className={styles.field}>
              <label htmlFor={availabilityLabelId} className={styles.label}>
                Mention de disponibilité <span className={styles.optional}>(facultatif)</span>
              </label>
              <input
                id={availabilityLabelId}
                name="availabilityLabel"
                type="text"
                maxLength={60}
                className={styles.input}
                defaultValue={current?.availabilityLabel ?? ''}
                aria-invalid={fieldErrors?.availabilityLabel ? 'true' : undefined}
                aria-describedby={fieldErrors?.availabilityLabel ? `${availabilityLabelId}-err` : undefined}
                disabled={pending}
              />
              {fieldErrors?.availabilityLabel?.[0] ? (
                <p id={`${availabilityLabelId}-err`} className={styles.fieldError}>
                  {fieldErrors.availabilityLabel[0]}
                </p>
              ) : null}
            </div>
          </div>
        </div>

        <div>
          <h3 className={styles.groupTitle}>Coordonnées</h3>
          <div className={styles.fieldsGrid}>
            <div className={styles.field}>
              <label htmlFor={contactEmailId} className={styles.label}>
                Email de contact
              </label>
              <input
                id={contactEmailId}
                name="contactEmail"
                type="email"
                required
                maxLength={254}
                className={styles.input}
                defaultValue={current?.contactEmail ?? ''}
                aria-invalid={fieldErrors?.contactEmail ? 'true' : undefined}
                aria-describedby={fieldErrors?.contactEmail ? `${contactEmailId}-err` : undefined}
                disabled={pending}
              />
              {fieldErrors?.contactEmail?.[0] ? (
                <p id={`${contactEmailId}-err`} className={styles.fieldError}>
                  {fieldErrors.contactEmail[0]}
                </p>
              ) : null}
            </div>

            <div className={styles.field}>
              <label htmlFor={contactPhoneId} className={styles.label}>
                Téléphone affiché
              </label>
              <input
                id={contactPhoneId}
                name="contactPhone"
                type="tel"
                required
                className={styles.input}
                defaultValue={current?.contactPhone ?? ''}
                aria-invalid={fieldErrors?.contactPhone ? 'true' : undefined}
                aria-describedby={fieldErrors?.contactPhone ? `${contactPhoneId}-err` : undefined}
                disabled={pending}
              />
              {fieldErrors?.contactPhone?.[0] ? (
                <p id={`${contactPhoneId}-err`} className={styles.fieldError}>
                  {fieldErrors.contactPhone[0]}
                </p>
              ) : null}
            </div>

            <div className={styles.field}>
              <label htmlFor={whatsappNumberId} className={styles.label}>
                Numéro WhatsApp
              </label>
              <input
                id={whatsappNumberId}
                name="whatsappNumber"
                type="tel"
                required
                className={styles.input}
                defaultValue={current?.whatsappNumber ?? ''}
                aria-invalid={fieldErrors?.whatsappNumber ? 'true' : undefined}
                aria-describedby={`${whatsappNumberId}-hint${fieldErrors?.whatsappNumber ? ` ${whatsappNumberId}-err` : ''}`}
                disabled={pending}
              />
              <p id={`${whatsappNumberId}-hint`} className={styles.hint}>
                Format international sans le +, ex. 213674133175.
              </p>
              {fieldErrors?.whatsappNumber?.[0] ? (
                <p id={`${whatsappNumberId}-err`} className={styles.fieldError}>
                  {fieldErrors.whatsappNumber[0]}
                </p>
              ) : null}
            </div>
          </div>
        </div>

        <div>
          <h3 className={styles.groupTitle}>Réseaux sociaux</h3>
          <div className={styles.fieldsGrid}>
            <div className={styles.field}>
              <label htmlFor={instagramHandleId} className={styles.label}>
                Identifiant Instagram
              </label>
              <input
                id={instagramHandleId}
                name="instagramHandle"
                type="text"
                required
                maxLength={60}
                className={styles.input}
                defaultValue={current?.instagramHandle ?? ''}
                aria-invalid={fieldErrors?.instagramHandle ? 'true' : undefined}
                aria-describedby={fieldErrors?.instagramHandle ? `${instagramHandleId}-err` : undefined}
                disabled={pending}
              />
              {fieldErrors?.instagramHandle?.[0] ? (
                <p id={`${instagramHandleId}-err`} className={styles.fieldError}>
                  {fieldErrors.instagramHandle[0]}
                </p>
              ) : null}
            </div>

            <div className={styles.field}>
              <label htmlFor={instagramUrlId} className={styles.label}>
                Lien Instagram
              </label>
              <input
                id={instagramUrlId}
                name="instagramUrl"
                type="url"
                required
                className={styles.input}
                defaultValue={current?.instagramUrl ?? ''}
                aria-invalid={fieldErrors?.instagramUrl ? 'true' : undefined}
                aria-describedby={fieldErrors?.instagramUrl ? `${instagramUrlId}-err` : undefined}
                disabled={pending}
              />
              {fieldErrors?.instagramUrl?.[0] ? (
                <p id={`${instagramUrlId}-err`} className={styles.fieldError}>
                  {fieldErrors.instagramUrl[0]}
                </p>
              ) : null}
            </div>

            <div className={styles.field}>
              <label htmlFor={tiktokHandleId} className={styles.label}>
                Identifiant TikTok
              </label>
              <input
                id={tiktokHandleId}
                name="tiktokHandle"
                type="text"
                required
                maxLength={60}
                className={styles.input}
                defaultValue={current?.tiktokHandle ?? ''}
                aria-invalid={fieldErrors?.tiktokHandle ? 'true' : undefined}
                aria-describedby={fieldErrors?.tiktokHandle ? `${tiktokHandleId}-err` : undefined}
                disabled={pending}
              />
              {fieldErrors?.tiktokHandle?.[0] ? (
                <p id={`${tiktokHandleId}-err`} className={styles.fieldError}>
                  {fieldErrors.tiktokHandle[0]}
                </p>
              ) : null}
            </div>

            <div className={styles.field}>
              <label htmlFor={tiktokUrlId} className={styles.label}>
                Lien TikTok
              </label>
              <input
                id={tiktokUrlId}
                name="tiktokUrl"
                type="url"
                required
                className={styles.input}
                defaultValue={current?.tiktokUrl ?? ''}
                aria-invalid={fieldErrors?.tiktokUrl ? 'true' : undefined}
                aria-describedby={fieldErrors?.tiktokUrl ? `${tiktokUrlId}-err` : undefined}
                disabled={pending}
              />
              {fieldErrors?.tiktokUrl?.[0] ? (
                <p id={`${tiktokUrlId}-err`} className={styles.fieldError}>
                  {fieldErrors.tiktokUrl[0]}
                </p>
              ) : null}
            </div>
          </div>
        </div>

        <div className={styles.actionsRow}>
          <p className={styles.metaText}>
            {current?.updatedAt
              ? `Dernière mise à jour : ${formatDateLong(current.updatedAt)}`
              : 'Aucun paramètre enregistré pour le moment.'}
          </p>
          <button type="submit" className={styles.submitBtn} disabled={pending}>
            {pending ? 'Enregistrement…' : 'Enregistrer les paramètres'}
          </button>
        </div>
      </form>
    </section>
  )
}
