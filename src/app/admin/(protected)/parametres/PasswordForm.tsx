'use client'

import { useActionState, useEffect, useId, useRef } from 'react'
import type { ActionResult } from '@/lib/errors'
import { type ChangePasswordResult, changePasswordAction } from './actions'
import styles from './Parametres.module.css'

export function PasswordForm() {
  const [state, formAction, pending] = useActionState<ActionResult<ChangePasswordResult> | null, FormData>(
    changePasswordAction,
    null,
  )
  const formRef = useRef<HTMLFormElement>(null)

  useEffect(() => {
    if (state?.ok) {
      formRef.current?.reset()
    }
  }, [state])

  const fieldErrors = state && !state.ok ? state.fieldErrors : undefined

  const currentPasswordId = useId()
  const newPasswordId = useId()
  const confirmPasswordId = useId()

  return (
    <section className={styles.card} aria-labelledby="settings-password-heading">
      <h2 id="settings-password-heading" className={styles.sectionHeading}>
        Sécurité du compte
      </h2>
      <p className={styles.sectionLead}>
        Modifiez votre mot de passe administrateur. Par sécurité, toutes vos autres sessions actives seront
        déconnectées automatiquement.
      </p>

      <form ref={formRef} action={formAction} className={styles.form} noValidate>
        {state && !state.ok ? (
          <p className={styles.bannerError} role="alert" aria-live="polite">
            {state.message}
          </p>
        ) : null}

        {state?.ok ? (
          <p className={styles.bannerSuccess} role="status" aria-live="polite">
            Mot de passe modifié. Vos autres sessions ont été déconnectées.
          </p>
        ) : null}

        <div className={styles.fieldsGrid}>
          <div className={styles.field}>
            <label htmlFor={currentPasswordId} className={styles.label}>
              Mot de passe actuel
            </label>
            <input
              id={currentPasswordId}
              name="currentPassword"
              type="password"
              autoComplete="current-password"
              required
              maxLength={128}
              className={styles.input}
              aria-invalid={fieldErrors?.currentPassword ? 'true' : undefined}
              aria-describedby={fieldErrors?.currentPassword ? `${currentPasswordId}-err` : undefined}
              disabled={pending}
            />
            {fieldErrors?.currentPassword?.[0] ? (
              <p id={`${currentPasswordId}-err`} className={styles.fieldError}>
                {fieldErrors.currentPassword[0]}
              </p>
            ) : null}
          </div>

          <div className={styles.field}>
            <label htmlFor={newPasswordId} className={styles.label}>
              Nouveau mot de passe
            </label>
            <input
              id={newPasswordId}
              name="newPassword"
              type="password"
              autoComplete="new-password"
              required
              minLength={12}
              maxLength={128}
              className={styles.input}
              aria-invalid={fieldErrors?.newPassword ? 'true' : undefined}
              aria-describedby={`${newPasswordId}-hint${fieldErrors?.newPassword ? ` ${newPasswordId}-err` : ''}`}
              disabled={pending}
            />
            <p id={`${newPasswordId}-hint`} className={styles.hint}>
              12 caractères minimum, 128 maximum.
            </p>
            {fieldErrors?.newPassword?.[0] ? (
              <p id={`${newPasswordId}-err`} className={styles.fieldError}>
                {fieldErrors.newPassword[0]}
              </p>
            ) : null}
          </div>

          <div className={styles.field}>
            <label htmlFor={confirmPasswordId} className={styles.label}>
              Confirmer le nouveau mot de passe
            </label>
            <input
              id={confirmPasswordId}
              name="confirmPassword"
              type="password"
              autoComplete="new-password"
              required
              minLength={12}
              maxLength={128}
              className={styles.input}
              aria-invalid={fieldErrors?.confirmPassword ? 'true' : undefined}
              aria-describedby={fieldErrors?.confirmPassword ? `${confirmPasswordId}-err` : undefined}
              disabled={pending}
            />
            {fieldErrors?.confirmPassword?.[0] ? (
              <p id={`${confirmPasswordId}-err`} className={styles.fieldError}>
                {fieldErrors.confirmPassword[0]}
              </p>
            ) : null}
          </div>
        </div>

        <div className={styles.actionsRow}>
          <p className={styles.metaText}>Votre session actuelle reste connectée après la modification.</p>
          <button type="submit" className={styles.submitBtn} disabled={pending}>
            {pending ? 'Mise à jour…' : 'Changer le mot de passe'}
          </button>
        </div>
      </form>
    </section>
  )
}
