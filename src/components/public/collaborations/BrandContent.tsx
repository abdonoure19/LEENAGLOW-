import { ContentCard } from '@/components/public/ContentCard'
import { groupBrandItems } from '@/lib/collaborations'
import type { PublicPortfolioItem } from '@/lib/db/queries/public'
import styles from './Collaborations.module.css'

const ROMAN = ['i.', 'ii.', 'iii.', 'iv.', 'v.', 'vi.']

/** Contenus publiés d'une marque, regroupés par type ; seules les sections non vides s'affichent. */
export function BrandContent({ items }: { items: PublicPortfolioItem[] }) {
  const sections = groupBrandItems(items)
  const hasPlaceholders = items.some((i) => !i.thumbnailUrl)
  return (
    <>
      {sections.length > 1 ? (
        <nav className={styles.toc} aria-label="Types de contenus">
          {sections.map((s) => (
            <a key={s.id} href={`#${s.id}`}>
              {s.title}
              <sup>{s.items.length}</sup>
            </a>
          ))}
        </nav>
      ) : null}
      {sections.map((section, i) => (
        <section key={section.id} id={section.id} className={styles.group} aria-labelledby={`${section.id}-title`}>
          <header className={styles.groupHead} data-reveal>
            <span className={styles.groupNum}>{ROMAN[i]}</span>
            <h2 id={`${section.id}-title`}>{section.title}</h2>
            <span className={styles.groupCount}>
              {section.items.length} contenu{section.items.length > 1 ? 's' : ''}
            </span>
          </header>
          <div className={`${styles.cards} ${section.format === 'photo' ? styles.cardsPhoto : ''}`}>
            {section.items.map((item) => (
              <ContentCard key={item.id} item={item} layout="grid" format={section.format} showBrand={false} />
            ))}
          </div>
        </section>
      ))}
      <p className={styles.note}>
        Chaque carte ouvre la publication d’origine dans un nouvel onglet.
        {hasPlaceholders ? ' Les visuels marqués « provisoire » sont des illustrations, remplacées par les miniatures réelles dès qu’elles sont fournies.' : ''}
      </p>
    </>
  )
}
