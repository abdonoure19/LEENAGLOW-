import Image from 'next/image'
import styles from './Collaborations.module.css'

/**
 * Visuel d'identité d'une marque. Logo officiel s'il a été fourni ;
 * sinon une composition purement typographique « Leena × Marque » —
 * jamais un faux logo ni une illustration présentée comme un produit
 * de la marque (cahier §13).
 */
type Props = { name: string; logoUrl: string | null; size?: 'large' | 'small'; /** Variante carte : numéro d'ordre au lieu du nom (déjà affiché dessous). */ index?: number }

export function BrandMark({ name, logoUrl, size = 'large', index }: Props) {
  return (
    <div className={`${styles.mark} ${size === 'small' ? styles.markSmall : ''}`}>
      {logoUrl ? (
        <span className={styles.logo}>
          <Image src={logoUrl} alt={`Logo ${name}`} fill sizes={size === 'small' ? '160px' : '320px'} />
        </span>
      ) : index !== undefined ? (
        <span className={styles.number} aria-hidden="true">
          {String(index + 1).padStart(2, '0')}
        </span>
      ) : (
        <span className={styles.duo} aria-hidden="true">
          <span>Leena</span>
          <i>×</i>
          <b>{name}</b>
        </span>
      )}
    </div>
  )
}
