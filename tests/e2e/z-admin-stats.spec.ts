import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'

const ADMIN_EMAIL = 'e2e-admin@leenaglow.test'
const USER_EMAIL = 'e2e-user@leenaglow.test'

function getAdminPassword(): string {
  const pwd = process.env.E2E_ADMIN_PASSWORD
  if (!pwd) throw new Error('E2E_ADMIN_PASSWORD manquant.')
  return pwd
}

function getUserPassword(): string {
  const pwd = process.env.E2E_USER_PASSWORD
  if (!pwd) throw new Error('E2E_USER_PASSWORD manquant.')
  return pwd
}

test.describe('Phase 5A — Statistiques (§14.1)', () => {
  test('refuse l’accès anonyme et un compte non-admin à /admin/statistiques', async ({ page }) => {
    test.skip(test.info().project.name !== 'mobile', 'Exécuté après les suites publiques desktop/mobile')

    await page.goto('/admin/statistiques')
    await expect(page).toHaveURL(/\/admin\/login$/)

    await page.getByLabel('Adresse email').fill(USER_EMAIL)
    await page.getByLabel('Mot de passe').fill(getUserPassword())
    await page.getByRole('button', { name: 'Se connecter' }).click()
    await expect(page).toHaveURL(/\/admin\/login$/)

    await page.goto('/admin/statistiques')
    await expect(page).toHaveURL(/\/admin\/login$/)
  })

  test('scénario §14.1 : validation, sauvegarde, historique, persistance et mise à jour publique', async ({
    page,
  }) => {
    test.skip(test.info().project.name !== 'mobile', 'Exécuté après les suites publiques desktop/mobile')

    await page.goto('/admin/login')
    await page.getByLabel('Adresse email').fill(ADMIN_EMAIL)
    await page.getByLabel('Mot de passe').fill(getAdminPassword())
    await page.getByRole('button', { name: 'Se connecter' }).click()
    await expect(page).toHaveURL(/\/admin$/)

    await page.getByRole('link', { name: /Modifier les statistiques/ }).click()
    await expect(page).toHaveURL(/\/admin\/statistiques$/)
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Statistiques')

    // Validation négative bloquée côté serveur.
    await page.getByLabel('Abonnés Instagram').fill('-5')
    await page.getByRole('button', { name: 'Enregistrer' }).click()
    await expect(page.locator('form [role="alert"]')).toContainText('Certains champs sont invalides.')
    await expect(page.getByLabel('Abonnés Instagram')).toHaveAttribute('aria-invalid', 'true')

    // Sauvegarde valide des 5 compteurs.
    await page.getByLabel('Abonnés Instagram').fill('25400')
    await page.getByLabel(/Abonnements Instagram/).fill('2300')
    await page.getByLabel('Abonnés TikTok').fill('11200')
    await page.getByLabel('J’aime TikTok').fill('310500')
    await page.getByLabel('Vues de la vidéo la plus vue').fill('512000')
    await page.getByRole('button', { name: 'Enregistrer' }).click()

    await expect(page.getByRole('status')).toContainText('Statistiques enregistrées et publiées')
    await expect(page.getByRole('table')).toContainText(/25,4\sK/)
    await expect(page.getByRole('table')).toContainText(/11,2\sK/)

    await page.screenshot({ path: 'test-results/admin-statistiques-mobile.png', fullPage: true })

    // Persistance après rechargement.
    await page.reload()
    await expect(page.getByLabel('Abonnés Instagram')).toHaveValue('25400')
    await expect(page.getByLabel('Abonnés TikTok')).toHaveValue('11200')

    // Accessibilité axe-core et absence de débordement horizontal.
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
    expect(overflow).toBeLessThanOrEqual(0)
    const axe = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze()
    expect(axe.violations.filter((v) => v.impact === 'critical' || v.impact === 'serious')).toEqual([])

    // Le site public reflète immédiatement les nouvelles valeurs (updateTag('statistics')).
    await page.goto('/')
    await expect(page.locator('#audience')).toContainText(/25,4\sK/)
    await expect(page.locator('#audience')).toContainText(/11,2\sK/)
    await expect(page.locator('#audience')).toContainText(/310,5\sK/)
    await expect(page.locator('#audience')).toContainText(/512\sK/)
  })
})
