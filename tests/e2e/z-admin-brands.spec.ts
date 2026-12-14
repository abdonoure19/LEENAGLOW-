import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'
import sharp from 'sharp'

const ADMIN_EMAIL = 'e2e-admin@leenaglow.test'

function getAdminPassword(): string {
  const pwd = process.env.E2E_ADMIN_PASSWORD
  if (!pwd) throw new Error('E2E_ADMIN_PASSWORD manquant.')
  return pwd
}

test.describe('Phase 5C — Marques partenaires (§14.2)', () => {
  test('refuse l’accès anonyme à /admin/marques', async ({ page }) => {
    test.skip(test.info().project.name !== 'mobile', 'Exécuté après les suites publiques')

    await page.goto('/admin/marques')
    await expect(page).toHaveURL(/\/admin\/login$/)
  })

  test('scénario §14.2 : création avec logo, pages publiques, désactivation 404, réorganisation et suppression guidée', async ({
    page,
    request,
  }) => {
    test.skip(test.info().project.name !== 'mobile', 'Exécuté après les suites publiques')

    await page.goto('/admin/login')
    await page.getByLabel('Adresse email').fill(ADMIN_EMAIL)
    await page.getByLabel('Mot de passe').fill(getAdminPassword())
    await page.getByRole('button', { name: 'Se connecter' }).click()
    await expect(page).toHaveURL(/\/admin$/)
    await page.context().storageState({ path: 'test-results/.admin-auth.json' })

    await page.getByRole('link', { name: /Ajouter une marque/ }).click()
    await expect(page).toHaveURL(/\/admin\/marques\/nouvelle$/)

    // Auto-slug + upload de logo réel
    await page.getByLabel('Nom de la marque').fill('TEST Marque 5C')
    await expect(page.getByLabel('Slug (adresse de la page)')).toHaveValue('test-marque-5c')
    await page.getByLabel('Description courte (facultatif)').fill('Description test 5C.')

    const logoPng = await sharp({
      create: { width: 300, height: 300, channels: 3, background: { r: 36, g: 64, b: 47 } },
    })
      .png()
      .toBuffer()
    await page.locator('input[type="file"]').setInputFiles({
      name: 'logo-5c.png',
      mimeType: 'image/png',
      buffer: logoPng,
    })
    await expect(page.getByText(/WebP 300 × 300 px/)).toBeVisible()

    await page.getByRole('button', { name: 'Créer la marque' }).click()
    await expect(page).toHaveURL(/\/admin\/marques$/)
    await expect(page.getByRole('main')).toContainText('TEST Marque 5C')

    await page.screenshot({ path: 'test-results/admin-marques-mobile.png', fullPage: true })

    // Vérification immédiate sur /collaborations, /collaborations/test-marque-5c et sitemap.xml
    await page.goto('/collaborations/test-marque-5c')
    await expect(page.getByRole('heading', { level: 1 })).toContainText('TEST Marque 5C')
    const sitemapActive = await (await request.get('/sitemap.xml')).text()
    expect(sitemapActive).toContain('/collaborations/test-marque-5c')

    // Désactivation -> vrai 404 sur /collaborations/test-marque-5c et retrait du sitemap
    await page.goto('/admin/marques')
    const brandRow = page.getByRole('listitem').filter({ hasText: 'TEST Marque 5C' })
    await brandRow.getByRole('button', { name: 'Désactiver' }).click()
    await expect(page.getByRole('status')).toContainText('masquée du site public')

    const res404 = await request.get('/collaborations/test-marque-5c')
    expect(res404.status()).toBe(404)
    const sitemapInactive = await (await request.get('/sitemap.xml')).text()
    expect(sitemapInactive).not.toContain('/collaborations/test-marque-5c')

    // Réorganisation accessible (Monter)
    await brandRow.getByRole('button', { name: 'Monter TEST Marque 5C' }).click()
    await expect(page.getByRole('status')).toContainText('Ordre d’affichage enregistré.')

    // Suppression guidée d'une marque avec contenus (Bissane Lab) -> propose détachement, jamais suppression silencieuse
    const bissaneRow = page.getByRole('listitem').filter({ hasText: 'Bissane Lab' })
    await bissaneRow.getByRole('button', { name: 'Supprimer' }).click()
    await expect(page.getByRole('dialog')).toContainText('contenu(s) associé(s)')
    await expect(page.getByRole('button', { name: 'Détacher les contenus et supprimer' })).toBeDisabled()
    await page.getByRole('button', { name: 'Annuler' }).click()

    // Suppression définitive de TEST Marque 5C (0 contenu) avec saisie du nom
    await brandRow.getByRole('button', { name: 'Supprimer' }).click()
    await page.getByLabel(/Pour supprimer définitivement/).fill('TEST Marque 5C')
    await page.getByRole('button', { name: 'Supprimer définitivement' }).click()
    await expect(page.getByRole('status')).toContainText('a été supprimée.')

    // Accessibilité axe-core + aucun débordement horizontal
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
    expect(overflow).toBeLessThanOrEqual(0)
    const axe = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze()
    expect(axe.violations.filter((v) => v.impact === 'critical' || v.impact === 'serious')).toEqual([])
  })
})
