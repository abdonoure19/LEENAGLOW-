import Link from 'next/link'
import { brandPath, contentCountLabel } from '@/lib/collaborations'
import type { PublicBrandSummary } from '@/lib/db/queries/public'
import { BrandMark } from './BrandMark'
import styles from './Collaborations.module.css'

/** Carte d'une marque sur la page /collaborations : toute la carte est un lien. */
export function BrandCard({ brand, index }: { brand: PublicBrandSummary; index: number }) {
  return (
    <li className={styles.card} data-reveal>
      <Link href={brandPath(brand.slug)} className={styles.cardLink}>
        <BrandMark name={brand.name} logoUrl={brand.logoUrl} size="small" index={index} />
        <span className={styles.cardBody}>
          <span className={styles.cardName}>{brand.name}</span>
          {brand.category ? <span className={styles.cardCategory}>{brand.category}</span> : null}
          {brand.description ? <span className={styles.cardDesc}>{brand.description}</span> : null}
          <span className={styles.cardMeta}>{contentCountLabel(brand.contentCount)}</span>
          <span className={styles.cardMore}>
            Découvrir la collaboration <span aria-hidden="true">→</span>
          </span>
        </span>
      </Link>
    </li>
  )
}
