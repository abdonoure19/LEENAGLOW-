import type { Metadata } from 'next'
import { LogoMark, LogoWordmark } from '@/components/ui/Logo'
import { getActiveBrands, getPublicStatistics } from '@/lib/db/queries/public'
import { formatCompact, formatDateLong } from '@/lib/format'
import styles from './page.module.css'

/*
 * Page provisoire de la Phase 1 : elle vérifie la chaîne complète
 * base → cache → rendu serveur, ainsi que les polices et la palette.
 * Elle sera remplacée par la page d'accueil en Phase 2.
 */
export const metadata: Metadata = {
  robots: { index: false, follow: false },
}

const PALETTE = [
  ['Beige clair', '#F4EDE2'],
  ['Beige sable', '#E9DCC6'],
  ['Vert profond', '#24402F'],
  ['Vert sauge', '#9CBF9F'],
  ['Blanc cassé', '#FFFDF9'],
] as const

export default async function FoundationPage() {
  const [stats, brands] = await Promise.all([getPublicStatistics(), getActiveBrands()])

  return (
    <main id="contenu" className={styles.main}>
      <div className={styles.brand}>
        <LogoMark size={54} />
        <LogoWordmark />
      </div>

      <p className={styles.notice}>Site en préparation · fondation technique</p>

      <h1 className={styles.title}>
        Créatrice UGC <em>beauté</em>, Algérie.
      </h1>

      {stats ? (
        <section aria-labelledby="audience-title">
          <h2 id="audience-title" className="visually-hidden">
            Audience
          </h2>
          <dl className={styles.stats}>
            <div className={styles.stat}>
              <dd>{formatCompact(stats.instagramFollowers)}</dd>
              <dt>abonnés Instagram</dt>
            </div>
            <div className={styles.stat}>
              <dd>{formatCompact(stats.tiktokFollowers)}</dd>
              <dt>abonnés TikTok</dt>
            </div>
            <div className={styles.stat}>
              <dd>{formatCompact(stats.tiktokLikes)}</dd>
              <dt>j&apos;aime TikTok</dt>
            </div>
            <div className={styles.stat}>
              <dd>{formatCompact(stats.mostViewedVideo)}</dd>
              <dt>vues, vidéo la plus vue</dt>
            </div>
          </dl>
          <p className={styles.updated}>
            Chiffres relevés manuellement le {formatDateLong(stats.updatedAt)}, non synchronisés en direct.
          </p>
        </section>
      ) : (
        <p className={styles.empty}>Statistiques indisponibles pour le moment.</p>
      )}

      <section aria-labelledby="brands-title">
        <h2 id="brands-title" className="kick" style={{ fontFamily: 'var(--font-sans)', fontSize: 14 }}>
          Marques partenaires actives ({brands.length})
        </h2>
        {brands.length > 0 ? (
          <ul className={styles.brands} style={{ marginTop: 16 }}>
            {brands.map((b) => (
              <li key={b.slug}>{b.name}</li>
            ))}
          </ul>
        ) : (
          <p className={styles.empty}>Aucune marque active.</p>
        )}
      </section>

      <ul className={styles.palette} aria-label="Palette officielle">
        {PALETTE.map(([name, hex]) => (
          <li key={hex}>
            <span style={{ background: hex }} aria-hidden="true" />
            {name} {hex}
          </li>
        ))}
      </ul>

      <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
        <a className="btn btn-primary" href="#contenu">
          Bouton principal <span className="arrow">→</span>
        </a>
        <a className="btn btn-ghost" href="#contenu">
          Bouton secondaire
        </a>
      </div>
    </main>
  )
}
