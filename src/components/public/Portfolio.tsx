'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { CATEGORIES, CATEGORY_LABELS, type Category } from '@/lib/domain'
import type { PublicPortfolioItem, PublicSettings } from '@/lib/db/queries/public'
import { brandPath } from '@/lib/collaborations'
import { ContentCard } from './ContentCard'
import styles from './Portfolio.module.css'

type Filter = 'all' | Category

/** Portfolio général (cahier §5.5) : uniquement des contenus publiés en base. */
export function Portfolio({ items, settings }: { items: PublicPortfolioItem[]; settings: PublicSettings | null }) {
  const [filter, setFilter] = useState<Filter>('all')
  const railRef = useRef<HTMLDivElement>(null)
  const [progress, setProgress] = useState({ left: 0, width: 100 })

  const categories = useMemo(() => CATEGORIES.filter((c) => items.some((i) => i.category === c)), [items])
  const visible = filter === 'all' ? items : items.filter((i) => i.category === filter)
  const hasPlaceholders = visible.some((i) => !i.thumbnailUrl)

  useEffect(() => {
    const rail = railRef.current
    if (!rail) return
    const update = () => {
      const max = rail.scrollWidth - rail.clientWidth
      const width = Math.max(10, (rail.clientWidth / Math.max(rail.scrollWidth, 1)) * 100)
      setProgress({ width, left: max > 0 ? (rail.scrollLeft / max) * (100 - width) : 0 })
    }
    update()
    rail.addEventListener('scroll', update, { passive: true })
    window.addEventListener('resize', update)
    return () => {
      rail.removeEventListener('scroll', update)
      window.removeEventListener('resize', update)
    }
  }, [visible.length])

  const slide = (direction: 1 | -1) => {
    const rail = railRef.current
    if (!rail) return
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    rail.scrollBy({ left: direction * rail.clientWidth * 0.75, behavior: reduce ? 'auto' : 'smooth' })
  }

  const choose = (f: Filter) => {
    setFilter(f)
    railRef.current?.scrollTo({ left: 0 })
  }

  return (
    <section id="portfolio" className={`band ${styles.section}`} aria-labelledby="portfolio-title">
      <div className="wrap">
        <div className={styles.head}>
          <div>
            <span className="kick" data-reveal>
              Portfolio
            </span>
            <h2 id="portfolio-title" data-reveal>
              Des vidéos qui arrêtent le scroll.
            </h2>
          </div>
          {categories.length > 1 ? (
            <div className={styles.filters} role="group" aria-label="Filtrer par catégorie">
              <button type="button" aria-pressed={filter === 'all'} onClick={() => choose('all')}>
                Tout<sup>{items.length}</sup>
              </button>
              {categories.map((c) => (
                <button key={c} type="button" aria-pressed={filter === c} onClick={() => choose(c)}>
                  {CATEGORY_LABELS[c]}
                  <sup>{items.filter((i) => i.category === c).length}</sup>
                </button>
              ))}
            </div>
          ) : null}
        </div>

        {items.length === 0 ? (
          <div className={styles.empty}>
            <p className={styles.emptyTitle}>Les réalisations arrivent bientôt ici.</p>
            <p className="lead">
              Le portfolio est en cours de constitution avec les vidéos et photos validées par les marques. En attendant,
              retrouvez mes contenus directement sur mes comptes.
            </p>
            {settings ? (
              <p className={styles.emptyLinks}>
                <a className="btn btn-primary" href={settings.instagramUrl} target="_blank" rel="noopener noreferrer">
                  Instagram {settings.instagramHandle} <span aria-hidden="true">↗</span>
                  <span className="visually-hidden"> (nouvel onglet)</span>
                </a>
                <a className="btn btn-ghost" href={settings.tiktokUrl} target="_blank" rel="noopener noreferrer">
                  TikTok {settings.tiktokHandle} <span aria-hidden="true">↗</span>
                  <span className="visually-hidden"> (nouvel onglet)</span>
                </a>
              </p>
            ) : null}
          </div>
        ) : (
          <>
            <div
              ref={railRef}
              className={styles.rail}
              tabIndex={0}
              role="region"
              aria-label="Contenus du portfolio, défilement horizontal"
              onKeyDown={(e) => {
                if (e.key === 'ArrowRight') {
                  e.preventDefault()
                  slide(1)
                } else if (e.key === 'ArrowLeft') {
                  e.preventDefault()
                  slide(-1)
                }
              }}
            >
              {visible.map((item) => (
                <ContentCard key={item.id} item={item} brandHref={item.brand ? brandPath(item.brand.slug) : undefined} />
              ))}
            </div>
            <div className={styles.nav}>
              <p className={styles.note} aria-live="polite">
                {visible.length} contenu{visible.length > 1 ? 's' : ''}
                {filter !== 'all' ? ` en ${CATEGORY_LABELS[filter].toLowerCase()}` : ''}. Chaque carte ouvre la
                publication d’origine.
                {hasPlaceholders ? ' Les visuels marqués « provisoire » seront remplacés par les miniatures réelles.' : ''}
              </p>
              <div className={styles.progress} aria-hidden="true">
                <i style={{ left: `${progress.left}%`, width: `${progress.width}%` }} />
              </div>
              <div className={styles.arrows}>
                <button type="button" onClick={() => slide(-1)} aria-label="Contenus précédents">
                  ←
                </button>
                <button type="button" onClick={() => slide(1)} aria-label="Contenus suivants">
                  →
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </section>
  )
}
