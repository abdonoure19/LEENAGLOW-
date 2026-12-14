import { readFileSync } from 'node:fs'
import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'
import sharp from 'sharp'

test.describe('Phase 5D — Portfolio (§14.3)', () => {
  test('refuse l’accès anonyme à /admin/portfolio', async ({ page }) => {
    test.skip(test.info().project.name !== 'mobile', 'Exécuté après les suites publiques')

    await page.goto('/admin/portfolio')
    await expect(page).toHaveURL(/\/admin\/login$/)
  })

  test('scénario §14.3 : brouillon caché, publication, contenu indépendant, filtre, réorganisation, suppression et axe-core', async ({
    page,
    context,
  }) => {
    test.skip(test.info().project.name !== 'mobile', 'Exécuté après les suites publiques')

    const state = JSON.parse(readFileSync('test-results/.admin-auth.json', 'utf8')) as {
      cookies: Parameters<typeof context.addCookies>[0]
    }
    await context.addCookies(state.cookies)
    await page.goto('/admin')
    await expect(page).toHaveURL(/\/admin$/)

    // 1. Créer un contenu brouillon associé à Bissane Lab avec miniature réelle
    await page.getByRole('link', { name: /Ajouter une vidéo/ }).click()
    await expect(page).toHaveURL(/\/admin\/portfolio\/nouveau$/)

    await page.getByLabel('Titre').fill('TEST Reel 5D Brouillon')
    await page.getByLabel('Marque associée').selectOption({ label: 'Bissane Lab' })
    await page.getByLabel('Lien de la publication (https)').fill('https://www.instagram.com/reel/e2e-5d-1/')

    const thumbPng = await sharp({
      create: { width: 360, height: 640, channels: 3, background: { r: 156, g: 191, b: 159 } },
    })
      .png()
      .toBuffer()
    await page.locator('input[type="file"]').setInputFiles({
      name: 'thumb-5d.png',
      mimeType: 'image/png',
      buffer: thumbPng,
    })
    await expect(page.getByText(/WebP 360 × 640 px/)).toBeVisible()

    // Laisser isPublished décoché (brouillon) -> créer
    await page.getByRole('button', { name: 'Créer le contenu' }).click()
    await expect(page).toHaveURL(/\/admin\/portfolio$/)
    await expect(page.getByRole('main')).toContainText('TEST Reel 5D Brouillon')

    await page.screenshot({ path: 'test-results/admin-portfolio-mobile.png', fullPage: true })

    // Vérifier qu'un brouillon n'apparaît JAMAIS publiquement
    await page.goto('/collaborations/bissane-lab')
    await expect(page.getByRole('main')).not.toContainText('TEST Reel 5D Brouillon')

    // 2. Publier en un clic et vérifier visibilité publique sur la marque et l'accueil
    await page.goto('/admin/portfolio')
    const draftRow = page.getByRole('listitem').filter({ hasText: 'TEST Reel 5D Brouillon' })
    await draftRow.getByRole('button', { name: 'Publier' }).click()
    await expect(page.getByRole('status')).toContainText('est maintenant publié')

    await expect(async () => {
      await page.goto('/collaborations/bissane-lab')
      await expect(page.getByRole('main')).toContainText('TEST Reel 5D Brouillon')
    }).toPass({ timeout: 10_000 })
    await expect(async () => {
      await page.goto('/')
      await expect(page.locator('#portfolio')).toContainText('TEST Reel 5D Brouillon')
    }).toPass({ timeout: 10_000 })

    // 3. Créer un contenu indépendant publié (TikTok)
    await page.goto('/admin/portfolio/nouveau')
    await page.getByLabel('Titre').fill('TEST TikTok 5D Indépendant')
    await page.getByLabel('Type de contenu').selectOption('tiktok_video')
    await page.getByLabel('Lien de la publication (https)').fill('https://www.tiktok.com/@leena/video/555')
    await page.getByLabel('Publier ce contenu (visible publiquement)').check()
    await page.getByRole('button', { name: 'Créer le contenu' }).click()
    await expect(page).toHaveURL(/\/admin\/portfolio$/)

    await page.goto('/')
    await expect(page.locator('#portfolio')).toContainText('TEST TikTok 5D Indépendant')

    // 4. Modifier + dépublier
    await page.goto('/admin/portfolio')
    const tiktokRow = page.getByRole('listitem').filter({ hasText: 'TEST TikTok 5D Indépendant' })
    await tiktokRow.getByRole('link', { name: 'Modifier' }).click()
    await page.getByLabel('Titre').fill('TEST TikTok 5D Modifié')
    await page.getByRole('button', { name: 'Enregistrer les modifications' }).click()
    await expect(page.getByRole('status')).toContainText('Contenu enregistré')

    await page.goto('/admin/portfolio')
    const modifiedRow = page.getByRole('listitem').filter({ hasText: 'TEST TikTok 5D Modifié' })
    await modifiedRow.getByRole('button', { name: 'Dépublier' }).click()
    await expect(page.getByRole('status')).toContainText('repassé en brouillon')

    await page.goto('/')
    await expect(page.locator('#portfolio')).not.toContainText('TEST TikTok 5D Modifié')

    // 5. Réorganisation et persistance après rechargement
    await page.goto('/admin/portfolio')
    await page.getByRole('listitem').filter({ hasText: 'TEST TikTok 5D Modifié' }).getByRole('button', { name: 'Monter TEST TikTok 5D Modifié' }).click()
    await expect(page.getByRole('status')).toContainText('Ordre du portfolio enregistré.')
    await page.reload()
    await expect(page.getByRole('main')).toContainText('TEST TikTok 5D Modifié')

    // 6. Filtrage (par recherche) puis suppression confirmée
    await page.getByLabel('Recherche').fill('TEST TikTok 5D Modifié')
    await expect(page.getByRole('list', { name: 'Liste des contenus du portfolio' }).getByRole('listitem')).toHaveCount(1)
    await page.getByLabel('Recherche').fill('')

    for (const title of ['TEST TikTok 5D Modifié', 'TEST Reel 5D Brouillon']) {
      const row = page.getByRole('listitem').filter({ hasText: title })
      await row.getByRole('button', { name: 'Supprimer' }).click()
      await page.getByRole('button', { name: 'Confirmer la suppression' }).click()
      await expect(page.getByRole('status')).toContainText('a été supprimé.')
    }

    // 7. Accessibilité axe-core + aucun débordement horizontal à 412 px
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
    expect(overflow).toBeLessThanOrEqual(0)
    const axe = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze()
    expect(axe.violations.filter((v) => v.impact === 'critical' || v.impact === 'serious')).toEqual([])
  })
})
