import 'dotenv/config'
import { eq } from 'drizzle-orm'
import { closeDb, getDb } from '../src/lib/db/client'
import { brands, portfolioItems } from '../src/lib/db/schema'

/*
 * Données de TEST pour les tests de bout en bout uniquement.
 * Elles ne sont jamais insérées dans la base de développement ni en
 * production : le script refuse de s'exécuter hors de la base e2e
 * éphémère (en mémoire, port 5434) lancée par Playwright.
 */
async function main() {
  const afterBuild = process.argv.includes('--after-build')
  const url = process.env.DATABASE_URL ?? ''
  if (process.env.E2E_FIXTURES !== '1' || !/@(127\.0\.0\.1|localhost):5434\//.test(url)) {
    throw new Error('Refusé : ce script ne s’exécute que sur la base e2e éphémère (port 5434, E2E_FIXTURES=1).')
  }
  const db = getDb()

  if (afterBuild) {
    // Marque créée APRÈS le build : sa page n'est pas pré-générée et doit
    // être rendue à la première visite (test de génération à la demande).
    const [late] = await db
      .insert(brands)
      .values({ name: 'TEST Marque ajoutée', slug: 'test-marque-ajoutee', displayOrder: 999 })
      .returning({ id: brands.id })
    await db.insert(portfolioItems).values({
      title: 'TEST Reel marque ajoutée', brandId: late!.id, isPublished: true, showInGeneralPortfolio: false,
      platform: 'instagram', contentType: 'instagram_reel', category: 'skincare', externalUrl: 'https://www.instagram.com/reel/e2e-late/',
    })
    console.log('Marque de test ajoutée après le build.')
    return
  }

  const [bissane] = await db.select({ id: brands.id }).from(brands).where(eq(brands.slug, 'bissane-lab'))
  const [biova] = await db.select({ id: brands.id }).from(brands).where(eq(brands.slug, 'biova'))
  if (!bissane || !biova) throw new Error('Seed absent.')

  // Une marque désactivée : ses contenus ne doivent jamais apparaître.
  await db.update(brands).set({ isActive: false }).where(eq(brands.id, biova.id))

  const base = { platform: 'instagram' as const, contentType: 'instagram_reel' as const, isPublished: true }
  await db.insert(portfolioItems).values([
    { ...base, title: 'TEST Routine du soir', category: 'skincare', brandId: bissane.id, externalUrl: 'https://www.instagram.com/reel/e2e-test-1/', displayOrder: 1, publicationDate: '2026-11-02' },
    { ...base, title: 'TEST Rouge à lèvres', category: 'maquillage', brandId: null, externalUrl: 'https://www.instagram.com/reel/e2e-test-2/', displayOrder: 2 },
    { ...base, title: 'TEST Soin cheveux', category: 'cheveux', platform: 'tiktok', contentType: 'tiktok_video', brandId: null, externalUrl: 'https://www.tiktok.com/@leenacontentcreator/video/1', displayOrder: 3 },
    { ...base, title: 'TEST Sérum hydratant', category: 'skincare', brandId: null, externalUrl: 'https://www.instagram.com/reel/e2e-test-4/', displayOrder: 4 },
    { ...base, title: 'TEST Brouillon', category: 'skincare', isPublished: false, externalUrl: 'https://www.instagram.com/reel/e2e-draft/' },
    { ...base, title: 'TEST Marque désactivée', category: 'skincare', brandId: biova.id, externalUrl: 'https://www.instagram.com/reel/e2e-off/' },
  ])
  // Page de marque complète : description et un contenu de chaque type,
  // réservés à la page de la marque (absents du portfolio général).
  await db.update(brands).set({ description: 'TEST Marque de soins : sérums et crèmes pour une peau lumineuse.', category: 'Skincare' }).where(eq(brands.id, bissane.id))
  const onlyBrand = { brandId: bissane.id, isPublished: true, showInGeneralPortfolio: false, category: 'skincare' as const }
  await db.insert(portfolioItems).values([
    { ...onlyBrand, title: 'TEST Story routine', platform: 'instagram', contentType: 'instagram_story', externalUrl: 'https://www.instagram.com/stories/highlights/e2e-1/', displayOrder: 1 },
    { ...onlyBrand, title: 'TEST Highlight avis', platform: 'instagram', contentType: 'instagram_highlight', externalUrl: 'https://www.instagram.com/stories/highlights/e2e-2/', displayOrder: 2 },
    { ...onlyBrand, title: 'TEST Vidéo TikTok marque', platform: 'tiktok', contentType: 'tiktok_video', externalUrl: 'https://www.tiktok.com/@leenacontentcreator/video/2', displayOrder: 3 },
    { ...onlyBrand, title: 'TEST Photo UGC', platform: 'other', contentType: 'ugc_photo', externalUrl: null, displayOrder: 4 },
    { ...onlyBrand, title: 'TEST Unboxing colis', platform: 'instagram', contentType: 'unboxing', externalUrl: 'https://www.instagram.com/reel/e2e-unboxing/', displayOrder: 5 },
    { ...onlyBrand, title: 'TEST Brouillon marque', platform: 'instagram', contentType: 'instagram_reel', isPublished: false, externalUrl: 'https://www.instagram.com/reel/e2e-draft-2/' },
  ])
  console.log('Données de test e2e insérées.')
}

main()
  .catch((error: unknown) => {
    console.error('Échec des données e2e :', error instanceof Error ? error.message : error)
    process.exitCode = 1
  })
  .finally(closeDb)
