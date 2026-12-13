import Link from 'next/link'
import { brandPath, COLLABORATIONS_PATH } from '@/lib/collaborations'
import styles from './Collaborations.module.css'

type Ref = { name: string; slug: string }

/** Navigation entre collaborations (ordre défini par Leena). */
export function BrandNeighbors({ previous, next }: { previous: Ref | null; next: Ref | null }) {
  return (
    <nav className={styles.neighbors} aria-label="Autres collaborations">
      {previous ? (
        <Link href={brandPath(previous.slug)} className={styles.prev} rel="prev">
          <small>
            <span aria-hidden="true">←</span> Collaboration précédente
          </small>
          <b>{previous.name}</b>
        </Link>
      ) : (
        <span />
      )}
      <Link href={COLLABORATIONS_PATH} className={styles.all}>
        Toutes les collaborations
      </Link>
      {next ? (
        <Link href={brandPath(next.slug)} className={styles.next} rel="next">
          <small>
            Collaboration suivante <span aria-hidden="true">→</span>
          </small>
          <b>{next.name}</b>
        </Link>
      ) : (
        <span />
      )}
    </nav>
  )
}
