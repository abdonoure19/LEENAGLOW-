import Image from 'next/image'
import Link from 'next/link'
import { brandPath, COLLABORATIONS_PATH } from '@/lib/collaborations'
import type { PublicBrand } from '@/lib/db/queries/public'
import styles from './Brands.module.css'

/**
 * Marques partenaires actives (cahier §5.6), dans l'ordre défini par Leena.
 * Le défilement est décoratif ; la liste accessible en dessous fait foi.
 * Sans logo officiel fourni : nom exact en typographie, jamais de faux logo.
 * Chaque marque mène à sa page de collaboration.
 */
export function Brands({ brands }: { brands: PublicBrand[] }) {
  if (brands.length === 0) return null
  const rowA = brands.map((b) => b.name)
  const rowB = [...rowA.slice(Math.ceil(rowA.length / 2)), ...rowA.slice(0, Math.ceil(rowA.length / 2))]

  return (
    <section id="collaborations" className={`band ${styles.section}`} aria-labelledby="brands-title">
      <div className={`wrap ${styles.head}`}>
        <span className="kick" data-reveal>
          Marques partenaires
        </span>
        <h2 id="brands-title" data-reveal>
          Elles m’ont confié leurs produits.
        </h2>
        <p className="lead" data-reveal>
          Des marques beauté qui ont fait confiance à LeenaGlow pour présenter leurs produits.
        </p>
      </div>

      <div className={styles.marquee} aria-hidden="true">
        {[rowA, rowB].map((row, r) => (
          <div key={r} className={`${styles.row} ${r === 1 ? styles.reverse : ''}`}>
            {[...row, ...row].map((name, i) => (
              <span key={i} className={styles.name}>
                {name}
              </span>
            ))}
          </div>
        ))}
      </div>

      <ul className={`wrap ${styles.list}`}>
        {brands.map((brand) => {
          const content = (
            <>
              {brand.logoUrl ? (
                <span className={styles.logo}>
                  <Image src={brand.logoUrl} alt="" fill sizes="160px" />
                </span>
              ) : null}
              <span className={styles.brandName}>{brand.name}</span>
              {brand.description ? <span className={styles.desc}>{brand.description}</span> : null}
              <span className={styles.more}>
                Découvrir la collaboration <span aria-hidden="true">→</span>
              </span>
            </>
          )
          return (
            <li key={brand.slug} data-reveal>
              <Link className={styles.item} href={brandPath(brand.slug)}>
                {content}
              </Link>
            </li>
          )
        })}
      </ul>
      <p className={`wrap ${styles.all}`}>
        <Link className="btn btn-ghost" href={COLLABORATIONS_PATH}>
          Voir toutes les collaborations <span className="arrow">→</span>
        </Link>
      </p>
    </section>
  )
}
