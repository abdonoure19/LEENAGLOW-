'use client'

import { useActionState, useId } from 'react'
import type { AdminStatisticsData } from '@/lib/db/queries/admin-stats'
import type { ActionResult } from '@/lib/errors'
import { formatCompact, formatDateLong, formatInteger } from '@/lib/format'
import { updateStatisticsAction } from './actions'
import styles from './StatisticsForm.module.css'

export function StatisticsForm({ initialData }: { initialData: AdminStatisticsData }) {
  const [state, formAction, pending] = useActionState<ActionResult<AdminStatisticsData> | null, FormData>(
    updateStatisticsAction,
    null,
  )

  const data = state?.ok ? state.data : initialData
  const current = data.current
  const fieldErrors = state && !state.ok ? state.fieldErrors : undefined

  const igFollowersId = useId()
  const igFollowingId = useId()
  const ttFollowersId = useId()
  const ttLikesId = useId()
  const ttBestVideoId = useId()

  return (
    <>
      <header className={styles.header}>
        <span className="kick">Audience sociale</span>
        <h1 className={styles.title}>Statistiques</h1>
        <p className={styles.subtitle}>
          Modifiez vos chiffres Instagram et TikTok. L’enregistrement met à jour le site public et la date affichée.
        </p>
      </header>

      <section className={styles.card} aria-labelledby="stats-form-heading">
        <h2 id="stats-form-heading" className={styles.groupTitle}>
          Chiffres actuels
        </h2>

        <form action={formAction} className={styles.form} noValidate>
          {state && !state.ok ? (
            <p className={styles.bannerError} role="alert" aria-live="polite">
              {state.message}
            </p>
          ) : null}

          {state?.ok ? (
            <p className={styles.bannerSuccess} role="status" aria-live="polite">
              Statistiques enregistrées et publiées sur le site ({formatDateLong(state.data.current?.updatedAt ?? new Date())}).
            </p>
          ) : null}

          <div>
            <h3 className={styles.groupTitle}>Instagram</h3>
            <div className={styles.fieldsGrid}>
              <div className={styles.field}>
                <label htmlFor={igFollowersId} className={styles.label}>
                  Abonnés Instagram
                </label>
                <input
                  id={igFollowersId}
                  name="instagramFollowers"
                  type="text"
                  inputMode="numeric"
                  required
                  className={styles.input}
                  defaultValue={current?.instagramFollowers ?? ''}
                  aria-invalid={fieldErrors?.instagramFollowers ? 'true' : undefined}
                  aria-describedby={fieldErrors?.instagramFollowers ? `${igFollowersId}-err` : undefined}
                  disabled={pending}
                />
                {fieldErrors?.instagramFollowers?.[0] ? (
                  <p id={`${igFollowersId}-err`} className={styles.fieldError}>
                    {fieldErrors.instagramFollowers[0]}
                  </p>
                ) : null}
              </div>

              <div className={styles.field}>
                <label htmlFor={igFollowingId} className={styles.label}>
                  Abonnements Instagram <span className={styles.optional}>(facultatif)</span>
                </label>
                <input
                  id={igFollowingId}
                  name="instagramFollowing"
                  type="text"
                  inputMode="numeric"
                  className={styles.input}
                  defaultValue={current?.instagramFollowing ?? ''}
                  aria-invalid={fieldErrors?.instagramFollowing ? 'true' : undefined}
                  aria-describedby={fieldErrors?.instagramFollowing ? `${igFollowingId}-err` : undefined}
                  disabled={pending}
                />
                {fieldErrors?.instagramFollowing?.[0] ? (
                  <p id={`${igFollowingId}-err`} className={styles.fieldError}>
                    {fieldErrors.instagramFollowing[0]}
                  </p>
                ) : null}
              </div>
            </div>
          </div>

          <div>
            <h3 className={styles.groupTitle}>TikTok</h3>
            <div className={styles.fieldsGrid}>
              <div className={styles.field}>
                <label htmlFor={ttFollowersId} className={styles.label}>
                  Abonnés TikTok
                </label>
                <input
                  id={ttFollowersId}
                  name="tiktokFollowers"
                  type="text"
                  inputMode="numeric"
                  required
                  className={styles.input}
                  defaultValue={current?.tiktokFollowers ?? ''}
                  aria-invalid={fieldErrors?.tiktokFollowers ? 'true' : undefined}
                  aria-describedby={fieldErrors?.tiktokFollowers ? `${ttFollowersId}-err` : undefined}
                  disabled={pending}
                />
                {fieldErrors?.tiktokFollowers?.[0] ? (
                  <p id={`${ttFollowersId}-err`} className={styles.fieldError}>
                    {fieldErrors.tiktokFollowers[0]}
                  </p>
                ) : null}
              </div>

              <div className={styles.field}>
                <label htmlFor={ttLikesId} className={styles.label}>
                  J’aime TikTok
                </label>
                <input
                  id={ttLikesId}
                  name="tiktokLikes"
                  type="text"
                  inputMode="numeric"
                  required
                  className={styles.input}
                  defaultValue={current?.tiktokLikes ?? ''}
                  aria-invalid={fieldErrors?.tiktokLikes ? 'true' : undefined}
                  aria-describedby={fieldErrors?.tiktokLikes ? `${ttLikesId}-err` : undefined}
                  disabled={pending}
                />
                {fieldErrors?.tiktokLikes?.[0] ? (
                  <p id={`${ttLikesId}-err`} className={styles.fieldError}>
                    {fieldErrors.tiktokLikes[0]}
                  </p>
                ) : null}
              </div>

              <div className={styles.field}>
                <label htmlFor={ttBestVideoId} className={styles.label}>
                  Vues de la vidéo la plus vue
                </label>
                <input
                  id={ttBestVideoId}
                  name="mostViewedVideo"
                  type="text"
                  inputMode="numeric"
                  required
                  className={styles.input}
                  defaultValue={current?.mostViewedVideo ?? ''}
                  aria-invalid={fieldErrors?.mostViewedVideo ? 'true' : undefined}
                  aria-describedby={fieldErrors?.mostViewedVideo ? `${ttBestVideoId}-err` : undefined}
                  disabled={pending}
                />
                {fieldErrors?.mostViewedVideo?.[0] ? (
                  <p id={`${ttBestVideoId}-err`} className={styles.fieldError}>
                    {fieldErrors.mostViewedVideo[0]}
                  </p>
                ) : null}
              </div>
            </div>
          </div>

          <div className={styles.actionsRow}>
            <p className={styles.metaText}>
              {current?.updatedAt
                ? `Dernière mise à jour : ${formatDateLong(current.updatedAt)}`
                : 'Aucune statistique enregistrée.'}
            </p>
            <button type="submit" className={styles.submitBtn} disabled={pending}>
              {pending ? 'Enregistrement…' : 'Enregistrer'}
            </button>
          </div>
        </form>
      </section>

      <section className={styles.card} aria-labelledby="stats-history-heading">
        <h2 id="stats-history-heading" className={styles.groupTitle}>
          Historique des 10 derniers relevés
        </h2>

        {data.history.length > 0 ? (
          <div
            className={styles.historyTableWrap}
            tabIndex={0}
            role="region"
            aria-label="Historique des 10 derniers relevés"
          >
            <table className={styles.historyTable}>
              <thead>
                <tr>
                  <th scope="col">Date</th>
                  <th scope="col">IG Abonnés</th>
                  <th scope="col">IG Abonnements</th>
                  <th scope="col">TikTok Abonnés</th>
                  <th scope="col">TikTok J’aime</th>
                  <th scope="col">Meilleure vidéo</th>
                </tr>
              </thead>
              <tbody>
                {data.history.map((row) => (
                  <tr key={row.id}>
                    <td>{formatDateLong(row.recordedAt)}</td>
                    <td title={formatInteger(row.instagramFollowers)}>{formatCompact(row.instagramFollowers)}</td>
                    <td>{row.instagramFollowing !== null ? formatInteger(row.instagramFollowing) : '—'}</td>
                    <td title={formatInteger(row.tiktokFollowers)}>{formatCompact(row.tiktokFollowers)}</td>
                    <td title={formatInteger(row.tiktokLikes)}>{formatCompact(row.tiktokLikes)}</td>
                    <td title={formatInteger(row.mostViewedVideo)}>{formatCompact(row.mostViewedVideo)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className={styles.emptyText}>Aucun relevé historique enregistré pour le moment.</p>
        )}
      </section>
    </>
  )
}
