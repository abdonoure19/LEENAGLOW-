import { About } from '@/components/public/About'
import { Audience } from '@/components/public/Audience'
import { Brands } from '@/components/public/Brands'
import { Brief } from '@/components/public/Brief'
import { Faq } from '@/components/public/Faq'
import { Hero } from '@/components/public/Hero'
import { SpecialtiesMarquee } from '@/components/public/Marquee'
import { Method } from '@/components/public/Method'
import { Portfolio } from '@/components/public/Portfolio'
import { Services } from '@/components/public/Services'
import { Unboxing } from '@/components/public/Unboxing'
import { getActiveBrands, getGeneralPortfolio, getPublicSettings, getPublicStatistics } from '@/lib/db/queries/public'
import { readOr } from '@/lib/db/queries/safe'

/** Page d'accueil one-page (cahier §5). Toutes les données viennent de la base. */
export default async function HomePage() {
  const [stats, settings, brands, portfolio] = await Promise.all([
    readOr('statistiques', getPublicStatistics, null),
    readOr('paramètres', getPublicSettings, null),
    readOr('marques', getActiveBrands, []),
    readOr('portfolio', getGeneralPortfolio, []),
  ])

  return (
    <main id="contenu" tabIndex={-1}>
      <Hero stats={stats} settings={settings} />
      <SpecialtiesMarquee />
      <About />
      <Audience stats={stats} settings={settings} />
      <Services />
      <Unboxing />
      <Portfolio items={portfolio} settings={settings} />
      <Brands brands={brands} />
      <Method />
      {settings ? <Brief settings={settings} /> : null}
      <Faq />
    </main>
  )
}
