import type { PublicSettings, PublicStatistics } from '@/lib/db/queries/public'
import { formatDateLong } from '@/lib/format'
import { Counter } from './Counter'
import styles from './Audience.module.css'

type Props = { stats: PublicStatistics | null; settings: PublicSettings | null }

/** Bandeau audience (cahier §5.3) : valeurs et date issues de la base. */
export function Audience({ stats, settings }: Props) {
  return (
    <section id="audience" className={`band ${styles.audience}`} aria-labelledby="audience-title">
      <div className={`wrap ${styles.grid}`}>
        <div className={styles.intro}>
          <div>
            <span className="kick" data-reveal>
              Audience
            </span>
            <h2 id="audience-title" data-reveal>
              Une communauté qui regarde jusqu’au bout.
            </h2>
          </div>
          {stats ? (
            <p className={styles.stamp} data-reveal>
              Chiffres relevés le {formatDateLong(stats.updatedAt)}, mis à jour manuellement
            </p>
          ) : null}
        </div>

        {stats ? (
          <dl className={styles.stats}>
            <div className={`${styles.stat} ${styles.s1}`} data-reveal>
              <dt>abonnés Instagram</dt>
              <dd>
                <Counter value={stats.instagramFollowers} className={styles.value} />
                {settings ? (
                  <a href={settings.instagramUrl} target="_blank" rel="noopener noreferrer">
                    {settings.instagramHandle} <span aria-hidden="true">↗</span>
                    <span className="visually-hidden"> (Instagram, nouvel onglet)</span>
                  </a>
                ) : null}
              </dd>
            </div>
            <div className={`${styles.stat} ${styles.s2}`} data-reveal>
              <dt>abonnés TikTok</dt>
              <dd>
                <Counter value={stats.tiktokFollowers} className={styles.value} />
                {settings ? (
                  <a href={settings.tiktokUrl} target="_blank" rel="noopener noreferrer">
                    {settings.tiktokHandle} <span aria-hidden="true">↗</span>
                    <span className="visually-hidden"> (TikTok, nouvel onglet)</span>
                  </a>
                ) : null}
              </dd>
            </div>
            <div className={`${styles.stat} ${styles.s3}`} data-reveal>
              <dt>j’aime cumulés sur TikTok</dt>
              <dd>
                <Counter value={stats.tiktokLikes} className={styles.value} />
              </dd>
            </div>
            <div className={`${styles.stat} ${styles.s4}`} data-reveal>
              <dt>vues sur ma vidéo TikTok la plus vue</dt>
              <dd>
                <Counter value={stats.mostViewedVideo} className={styles.value} />
              </dd>
            </div>
          </dl>
        ) : (
          <p className="lead">Les chiffres d’audience sont momentanément indisponibles.</p>
        )}
      </div>
    </section>
  )
}
