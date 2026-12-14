import Link from 'next/link'
import { COLLABORATIONS_PATH } from '@/lib/collaborations'
import { formatCompact, formatDateLong, formatInteger } from '@/lib/format'
import styles from './OverviewGrid.module.css'

export type AdminOverviewData = {
  instagramFollowers: number | null
  tiktokFollowers: number | null
  tiktokLikes: number | null
  mostViewedVideo: number | null
  activeBrandsCount: number
  publishedItemsCount: number
  statisticsUpdatedAt: Date | null
}

type StatCard = {
  label: string
  value: string
  detail: string
}

/**
 * Vue d'ensemble en lecture seule (cahier §7.4) :
 * 7 indicateurs lus en base + 4 raccourcis.
 */
export function OverviewGrid({ data }: { data: AdminOverviewData }) {
  const cards: StatCard[] = [
    {
      label: 'Abonnés Instagram',
      value: data.instagramFollowers !== null ? formatCompact(data.instagramFollowers) : '—',
      detail: data.instagramFollowers !== null ? `${formatInteger(data.instagramFollowers)} exact` : 'Non renseigné',
    },
    {
      label: 'Abonnés TikTok',
      value: data.tiktokFollowers !== null ? formatCompact(data.tiktokFollowers) : '—',
      detail: data.tiktokFollowers !== null ? `${formatInteger(data.tiktokFollowers)} exact` : 'Non renseigné',
    },
    {
      label: 'J’aime TikTok',
      value: data.tiktokLikes !== null ? formatCompact(data.tiktokLikes) : '—',
      detail: data.tiktokLikes !== null ? `${formatInteger(data.tiktokLikes)} exact` : 'Non renseigné',
    },
    {
      label: 'Vidéo la plus vue',
      value: data.mostViewedVideo !== null ? formatCompact(data.mostViewedVideo) : '—',
      detail: data.mostViewedVideo !== null ? `${formatInteger(data.mostViewedVideo)} vues` : 'Non renseigné',
    },
    {
      label: 'Marques actives',
      value: formatInteger(data.activeBrandsCount),
      detail: 'Visibles sur /collaborations',
    },
    {
      label: 'Contenus publiés',
      value: formatInteger(data.publishedItemsCount),
      detail: 'Visibles publiquement',
    },
    {
      label: 'Dernière mise à jour des stats',
      value: data.statisticsUpdatedAt ? formatDateLong(data.statisticsUpdatedAt) : '—',
      detail: 'Date affichée sur le site public',
    },
  ]

  return (
    <>
      <header className={styles.header}>
        <span className="kick">Tableau de bord</span>
        <h1 className={styles.title}>Vue d’ensemble</h1>
        <p className={styles.subtitle}>
          Indicateurs actuels lus depuis la base de données. Les outils d’édition arrivent en Phase 5.
        </p>
      </header>

      <section aria-labelledby="overview-stats-heading">
        <h2 id="overview-stats-heading" className={styles.sectionTitle}>
          Indicateurs clés
        </h2>
        <ul className={styles.statsGrid}>
          {cards.map((card) => (
            <li key={card.label} className={styles.statCard}>
              <span className={styles.statLabel}>{card.label}</span>
              <strong className={styles.statValue}>{card.value}</strong>
              <span className={styles.statDetail}>{card.detail}</span>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="overview-shortcuts-heading">
        <h2 id="overview-shortcuts-heading" className={styles.sectionTitle}>
          Raccourcis
        </h2>
        <ul className={styles.shortcutsGrid}>
          <li>
            <Link href={COLLABORATIONS_PATH} className={styles.shortcutLink}>
              <span className={styles.shortcutTitle}>Voir les collaborations</span>
              <span className={styles.shortcutMeta}>Ouvrir la page publique →</span>
            </Link>
          </li>
          <li>
            <Link href="/admin/statistiques" className={styles.shortcutLink}>
              <span className={styles.shortcutTitle}>Modifier les statistiques</span>
              <span className={styles.shortcutMeta}>Mettre à jour les compteurs →</span>
            </Link>
          </li>
          <li>
            <Link href="/admin/marques/nouvelle" className={styles.shortcutLink}>
              <span className={styles.shortcutTitle}>Ajouter une marque</span>
              <span className={styles.shortcutMeta}>Créer un partenaire →</span>
            </Link>
          </li>
          <li>
            <Link href="/admin/portfolio/nouveau" className={styles.shortcutLink}>
              <span className={styles.shortcutTitle}>Ajouter une vidéo</span>
              <span className={styles.shortcutMeta}>Publier une réalisation →</span>
            </Link>
          </li>
        </ul>
      </section>
    </>
  )
}
