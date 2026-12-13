import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { BrandContent } from '@/components/public/collaborations/BrandContent'
import { BrandMark } from '@/components/public/collaborations/BrandMark'
import { BrandNeighbors } from '@/components/public/collaborations/BrandNeighbors'
import { Breadcrumb } from '@/components/public/collaborations/Breadcrumb'
import { CollabCta } from '@/components/public/collaborations/CollabCta'
import styles from '@/components/public/collaborations/Collaborations.module.css'
import { brandMetaDescription, brandNeighbors, brandPath, COLLABORATIONS_PATH, contentCountLabel } from '@/lib/collaborations'
import { getBrandPage, getBrandSummaries, getPublicSettings } from '@/lib/db/queries/public'
import { readOr } from '@/lib/db/queries/safe'
import { getSiteUrl } from '@/lib/env'
import { pageMetadata } from '@/lib/seo'
import { isValidSlug } from '@/lib/slug'

type Props = { params: Promise<{ slug: string }> }

/** Slug volontairement invalide : garantit au moins un paramètre au build (exigence de Cache Components) sans requête. */
const NO_BRAND_PLACEHOLDER = '__aucune-marque__'

/**
 * Pages pré-générées au build pour chaque marque active. Une marque créée
 * ensuite est rendue à la première visite puis mise en cache.
 */
export async function generateStaticParams() {
  const brands = await getBrandSummaries()
  return brands.length > 0 ? brands.map((b) => ({ slug: b.slug })) : [{ slug: NO_BRAND_PLACEHOLDER }]
}

/** Slug mal formé : 404 sans interroger la base (et sans créer d'entrée de cache). */
async function loadBrand(slug: string) {
  if (!isValidSlug(slug)) return null
  return getBrandPage(slug)
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const page = await readOr(`métadonnées marque ${slug}`, () => loadBrand(slug), null)
  if (!page) return { title: 'Collaboration introuvable', robots: { index: false, follow: false } }
  return pageMetadata({
    title: `Collaboration ${page.brand.name}`,
    description: brandMetaDescription(page.brand, page.items),
    path: brandPath(page.brand.slug),
    images: null, // image générée par opengraph-image.tsx
  })
}

export default async function BrandPage({ params }: Props) {
  const { slug } = await params
  const page = await loadBrand(slug)
  if (!page) notFound()

  const [allBrands, settings] = await Promise.all([
    readOr('marques (navigation)', getBrandSummaries, []),
    readOr('paramètres', getPublicSettings, null),
  ])
  const { brand, items } = page
  const { previous, next } = brandNeighbors(allBrands, brand.slug)

  const site = getSiteUrl()
  const breadcrumbLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Accueil', item: `${site}/` },
      { '@type': 'ListItem', position: 2, name: 'Collaborations', item: `${site}${COLLABORATIONS_PATH}` },
      { '@type': 'ListItem', position: 3, name: brand.name, item: `${site}${brandPath(brand.slug)}` },
    ],
  }

  return (
    <main id="contenu" tabIndex={-1}>
      <script
        type="application/ld+json"
        // Données statiques sérialisées côté serveur ; « < » échappé pour rester dans la balise.
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbLd).replace(/</g, '\\u003c') }}
      />
      <header className={styles.pageHead}>
        <div className="wrap">
          <Breadcrumb
            items={[{ label: 'Accueil', href: '/' }, { label: 'Collaborations', href: COLLABORATIONS_PATH }, { label: brand.name }]}
          />
          <div className={styles.brandHero}>
            <div>
              <span className="kick" data-reveal>
                Collaboration
              </span>
              <h1 className={styles.title} data-reveal>
                {brand.name}
              </h1>
              {brand.description ? (
                <p className={`lead ${styles.description}`} data-reveal>
                  {brand.description}
                </p>
              ) : null}
              <ul className={styles.stats} aria-label="En bref">
                {brand.category ? <li>{brand.category}</li> : null}
                <li>{contentCountLabel(items.length)}</li>
              </ul>
            </div>
            <BrandMark name={brand.name} logoUrl={brand.logoUrl} />
          </div>
        </div>
      </header>

      <section className="band" aria-label={`Contenus réalisés pour ${brand.name}`} style={{ paddingTop: 0 }}>
        <div className="wrap">
          {items.length > 0 ? (
            <BrandContent items={items} />
          ) : (
            <div className={styles.empty}>
              <p className={styles.emptyTitle}>Les contenus de cette collaboration arrivent bientôt.</p>
              <p className="lead">
                Ils seront présentés ici dès leur publication. En attendant, retrouvez mes vidéos sur mes comptes.
              </p>
              {settings ? (
                <p className={styles.emptyLinks}>
                  <a className="btn btn-primary" href={settings.instagramUrl} target="_blank" rel="noopener noreferrer">
                    Instagram <span aria-hidden="true">↗</span>
                    <span className="visually-hidden"> (nouvel onglet)</span>
                  </a>
                  <a className="btn btn-ghost" href={settings.tiktokUrl} target="_blank" rel="noopener noreferrer">
                    TikTok <span aria-hidden="true">↗</span>
                    <span className="visually-hidden"> (nouvel onglet)</span>
                  </a>
                </p>
              ) : null}
            </div>
          )}
        </div>
      </section>

      <BrandNeighbors previous={previous} next={next} />
      <CollabCta />
    </main>
  )
}
