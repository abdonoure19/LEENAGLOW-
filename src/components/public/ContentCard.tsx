import Image from 'next/image'
import Link from 'next/link'
import { CATEGORY_LABELS, CONTENT_TYPE_LABELS, PLATFORM_LABELS, type Category } from '@/lib/domain'
import type { PublicPortfolioItem } from '@/lib/db/queries/public'
import { formatDateLong } from '@/lib/format'
import { ExternalIcon } from './icons'
import { Product, type ProductName } from './Product'
import styles from './ContentCard.module.css'

const PLACEHOLDER: Record<Category, { bg: string; product: ProductName }> = {
  skincare: { bg: 'linear-gradient(170deg,#cfe0d0,#9CBF9F 55%,#4f7d5b)', product: 'serum' },
  maquillage: { bg: 'linear-gradient(170deg,#f3e2d8,#d9ab98 55%,#8b5646)', product: 'lip' },
  cheveux: { bg: 'linear-gradient(170deg,#f4ede2,#d9c7a8 55%,#8f7550)', product: 'pump' },
  hygiene: { bg: 'linear-gradient(170deg,#e8f1e8,#b9d6bb 55%,#3f6e52)', product: 'tube' },
  autre: { bg: 'linear-gradient(170deg,#f4ede2,#e9dcc6 55%,#9CBF9F)', product: 'jar' },
}

function actionLabel(item: PublicPortfolioItem): string {
  if (item.platform === 'instagram') return 'Voir sur Instagram'
  if (item.platform === 'tiktok') return 'Voir sur TikTok'
  return 'Voir la publication'
}

/**
 * Carte d'un contenu (portfolio général et pages de marque).
 * Jamais de lecteur simulé : la carte ouvre la publication d'origine dans
 * un nouvel onglet (cahier §6.3, §7.8). Sans miniature fournie, un visuel
 * illustratif est affiché avec la mention « Visuel provisoire ».
 */
type Props = {
  item: PublicPortfolioItem
  /** Lien vers la page de la marque (masqué si absent). */
  brandHref?: string
  /** rail : carte de largeur fixe dans un défilement ; grid : remplit sa cellule. */
  layout?: 'rail' | 'grid'
  /** portrait : 9:16 (vidéos) ; photo : 4:5. */
  format?: 'portrait' | 'photo'
  showBrand?: boolean
}

export function ContentCard({ item, brandHref, layout = 'rail', format = 'portrait', showBrand = true }: Props) {
  const placeholder = PLACEHOLDER[item.category]
  const meta = [CONTENT_TYPE_LABELS[item.contentType], item.publicationDate ? formatDateLong(`${item.publicationDate}T12:00:00Z`) : null]
    .filter(Boolean)
    .join(' · ')

  const visual = (
    <span className={styles.visual}>
      {item.thumbnailUrl ? (
        <Image src={item.thumbnailUrl} alt="" fill sizes={layout === 'grid' ? '(max-width: 600px) 50vw, 300px' : '(max-width: 600px) 70vw, 290px'} className={styles.thumb} />
      ) : (
        <>
          <span className={styles.placeholderBg} style={{ background: placeholder.bg }} />
          <span className={styles.placeholderProduct}>
            <Product name={placeholder.product} align="center" />
          </span>
          <span className={styles.badge}>Visuel provisoire</span>
        </>
      )}
    </span>
  )

  const body = (
    <span className={styles.text}>
      <span className={styles.category}>{CATEGORY_LABELS[item.category]}</span>
      <span className={styles.title}>{item.title}</span>
      <span className={styles.meta}>{meta}</span>
    </span>
  )

  return (
    <article className={`${styles.card} ${layout === 'grid' ? styles.grid : ''} ${format === 'photo' ? styles.photo : ''}`}>
      {item.externalUrl ? (
        <a className={styles.link} href={item.externalUrl} target="_blank" rel="noopener noreferrer">
          {visual}
          {body}
          <span className={styles.action}>
            {actionLabel(item)} <ExternalIcon />
            <span className="visually-hidden"> (nouvel onglet)</span>
          </span>
        </a>
      ) : (
        <div className={styles.link}>
          {visual}
          {body}
        </div>
      )}
      {showBrand && item.brand ? (
        <p className={styles.brand}>
          {brandHref ? (
            <Link href={brandHref}>
              Collaboration {item.brand.name} <span aria-hidden="true">→</span>
            </Link>
          ) : (
            <>Collaboration {item.brand.name}</>
          )}
        </p>
      ) : null}
      <p className="visually-hidden">Plateforme : {PLATFORM_LABELS[item.platform]}</p>
    </article>
  )
}
