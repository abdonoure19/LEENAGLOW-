import Link from 'next/link'
import { BrandCard } from '@/components/public/collaborations/BrandCard'
import { Breadcrumb } from '@/components/public/collaborations/Breadcrumb'
import { CollabCta } from '@/components/public/collaborations/CollabCta'
import styles from '@/components/public/collaborations/Collaborations.module.css'
import { COLLABORATIONS_PATH } from '@/lib/collaborations'
import { getBrandSummaries } from '@/lib/db/queries/public'
import { readOr } from '@/lib/db/queries/safe'
import { pageMetadata } from '@/lib/seo'

export const metadata = pageMetadata({
  title: 'Collaborations',
  description:
    'Les marques beauté qui ont confié leurs produits à Leena, créatrice UGC en Algérie : skincare, maquillage, cheveux et hygiène.',
  path: COLLABORATIONS_PATH,
})

/** Vue de toutes les marques actives (cahier §4.3, §6). */
export default async function CollaborationsPage() {
  const brands = await readOr('marques (collaborations)', getBrandSummaries, [])
  const withContent = brands.filter((b) => b.contentCount > 0).length

  return (
    <main id="contenu" tabIndex={-1}>
      <header className={styles.pageHead}>
        <div className="wrap">
          <Breadcrumb items={[{ label: 'Accueil', href: '/' }, { label: 'Collaborations' }]} />
          <span className="kick" data-reveal>
            Collaborations
          </span>
          <h1 className={styles.title} data-reveal>
            Les marques qui m’ont confié <em>leurs produits.</em>
          </h1>
          <p className="lead" data-reveal>
            Chaque collaboration a sa page : la marque, ce que j’ai créé pour elle, et les liens vers les publications
            d’origine.
          </p>
          {brands.length > 0 ? (
            <ul className={styles.stats} aria-label="En bref">
              <li>
                {brands.length} marque{brands.length > 1 ? 's' : ''} partenaire{brands.length > 1 ? 's' : ''}
              </li>
              {withContent > 0 ? (
                <li>
                  {withContent} avec contenus publiés
                </li>
              ) : null}
            </ul>
          ) : null}
        </div>
      </header>

      <section className="band" aria-label="Marques partenaires" style={{ paddingTop: 0 }}>
        <div className="wrap">
          {brands.length > 0 ? (
            <ul className={styles.grid}>
              {brands.map((brand, i) => (
                <BrandCard key={brand.slug} brand={brand} index={i} />
              ))}
            </ul>
          ) : (
            <div className={styles.empty}>
              <p className={styles.emptyTitle}>Les collaborations seront présentées ici très bientôt.</p>
              <p className="lead">La liste des marques partenaires est en cours de mise à jour.</p>
              <p className={styles.emptyLinks}>
                <Link className="btn btn-primary" href="/#brief">
                  Proposer une collaboration <span className="arrow">→</span>
                </Link>
              </p>
            </div>
          )}
        </div>
      </section>

      <CollabCta />
    </main>
  )
}
