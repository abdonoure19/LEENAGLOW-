import { readFileSync } from 'node:fs'
import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'

const ADMIN_EMAIL = 'e2e-admin@leenaglow.test'

function getAdminPassword(): string {
  const pwd = process.env.E2E_ADMIN_PASSWORD
  if (!pwd) throw new Error('E2E_ADMIN_PASSWORD manquant dans l’environnement de test.')
  return pwd
}

test.describe('Phase 5E — Paramètres publics & mot de passe', () => {
  test('refuse l’accès anonyme à /admin/parametres', async ({ page }) => {
    test.skip(test.info().project.name !== 'mobile', 'Exécuté après les suites publiques desktop/mobile')

    await page.goto('/admin/parametres')
    await expect(page).toHaveURL(/\/admin\/login$/)
  })

  test('modification des paramètres publics, mise à jour de /, changement de mot de passe et révocation des autres sessions', async ({
    page,
    context,
    browser,
  }) => {
    test.skip(test.info().project.name !== 'mobile', 'Exécuté après les suites publiques desktop/mobile')

    const state = JSON.parse(readFileSync('test-results/.admin-auth.json', 'utf8')) as {
      cookies: Parameters<typeof context.addCookies>[0]
    }
    await context.addCookies(state.cookies)

    // Ouvrir depuis la navigation admin
    await page.goto('/admin')
    await expect(page).toHaveURL(/\/admin$/)
    await page.getByRole('button', { name: 'Menu' }).click()
    await page.getByRole('link', { name: 'Paramètres' }).click()
    await expect(page).toHaveURL(/\/admin\/parametres$/)
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Paramètres')

    const settingsSection = page.locator('section', { hasText: 'Informations publiques' })
    const passwordSection = page.locator('section', { hasText: 'Sécurité du compte' })

    // Validation serveur : email invalide refusé
    const emailInput = page.getByLabel('Email de contact')
    const originalEmail = await emailInput.inputValue()
    await emailInput.fill('email-invalide')
    await page.getByRole('button', { name: 'Enregistrer les paramètres' }).click()
    await expect(settingsSection.locator('[role="alert"]')).toContainText('Certains champs sont invalides.')
    await expect(emailInput).toHaveAttribute('aria-invalid', 'true')

    // Modification valide des paramètres publics
    const originalTagline = await page.getByLabel(/Accroche de l’accueil/).inputValue()
    const newTagline = 'Créatrice UGC beauté & skincare — E2E'
    const newAvailability = 'Disponible ce mois-ci'
    await emailInput.fill(originalEmail)
    await page.getByLabel(/Accroche de l’accueil/).fill(newTagline)
    await page.getByLabel(/Mention de disponibilité/).fill(newAvailability)
    await page.getByRole('button', { name: 'Enregistrer les paramètres' }).click()
    await expect(settingsSection.getByRole('status')).toContainText('Paramètres publics enregistrés et publiés')

    // Persistance après rechargement
    await page.reload()
    await expect(page.getByLabel(/Accroche de l’accueil/)).toHaveValue(newTagline)
    await expect(page.getByLabel(/Mention de disponibilité/)).toHaveValue(newAvailability)

    // Vérification sur le site public (/)
    await page.goto('/')
    await expect(page.locator('#accueil')).toContainText(newTagline)
    await expect(page.locator('#accueil')).toContainText(newAvailability)

    // Retour sur /admin/parametres et restauration de l'accroche initiale
    await page.goto('/admin/parametres')
    await page.getByLabel(/Accroche de l’accueil/).fill(originalTagline)
    await page.getByRole('button', { name: 'Enregistrer les paramètres' }).click()
    await expect(settingsSection.getByRole('status')).toContainText('Paramètres publics enregistrés et publiés')

    // Accessibilité axe-core et absence de débordement horizontal à 412px
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
    expect(overflow).toBeLessThanOrEqual(0)
    const axe = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze()
    expect(axe.violations.filter((v) => v.impact === 'critical' || v.impact === 'serious')).toEqual([])

    await page.screenshot({ path: 'test-results/admin-parametres-mobile.png', fullPage: true })

    // --- Changement de mot de passe & révocation des autres sessions ---
    const initialPassword = getAdminPassword()
    const updatedPassword = `${initialPassword}-New5E`

    // Créer une seconde session indépendante (autre navigateur/appareil)
    const otherContext = await browser.newContext()
    const otherPage = await otherContext.newPage()
    await otherPage.goto('/admin/login')
    await otherPage.getByLabel('Adresse email').fill(ADMIN_EMAIL)
    await otherPage.getByLabel('Mot de passe').fill(initialPassword)
    await otherPage.getByRole('button', { name: 'Se connecter' }).click()
    await expect(otherPage).toHaveURL(/\/admin$/)

    // 1. Validation : mot de passe trop court
    await page.getByLabel('Mot de passe actuel').fill(initialPassword)
    await page.getByLabel('Nouveau mot de passe', { exact: true }).fill('court')
    await page.getByLabel('Confirmer le nouveau mot de passe').fill('court')
    await page.getByRole('button', { name: 'Changer le mot de passe' }).click()
    await expect(passwordSection.locator('[role="alert"]')).toContainText('Certains champs sont invalides.')
    await expect(page.getByLabel('Nouveau mot de passe', { exact: true })).toHaveAttribute('aria-invalid', 'true')

    // 2. Validation : confirmation différente
    await page.getByLabel('Mot de passe actuel').fill(initialPassword)
    await page.getByLabel('Nouveau mot de passe', { exact: true }).fill(updatedPassword)
    await page.getByLabel('Confirmer le nouveau mot de passe').fill('AutreMotDePasse!2026')
    await page.getByRole('button', { name: 'Changer le mot de passe' }).click()
    await expect(passwordSection.locator('[role="alert"]')).toContainText('Certains champs sont invalides.')
    await expect(page.getByLabel('Confirmer le nouveau mot de passe')).toHaveAttribute('aria-invalid', 'true')

    // 3. Mot de passe actuel incorrect
    await page.getByLabel('Mot de passe actuel').fill('MauvaisMotDePasse!2026')
    await page.getByLabel('Nouveau mot de passe', { exact: true }).fill(updatedPassword)
    await page.getByLabel('Confirmer le nouveau mot de passe').fill(updatedPassword)
    await page.getByRole('button', { name: 'Changer le mot de passe' }).click()
    await expect(passwordSection.locator('[role="alert"]')).toContainText('Mot de passe actuel incorrect')

    // 4. Changement valide -> succès + session courante maintenue
    await page.getByLabel('Mot de passe actuel').fill(initialPassword)
    await page.getByLabel('Nouveau mot de passe', { exact: true }).fill(updatedPassword)
    await page.getByLabel('Confirmer le nouveau mot de passe').fill(updatedPassword)
    await page.getByRole('button', { name: 'Changer le mot de passe' }).click()
    await expect(passwordSection.getByRole('status')).toContainText(
      'Mot de passe modifié. Vos autres sessions ont été déconnectées.',
    )

    // La session courante reste connectée après rechargement
    await page.reload()
    await expect(page).toHaveURL(/\/admin\/parametres$/)

    // L'autre session est révoquée
    await otherPage.goto('/admin')
    await expect(otherPage).toHaveURL(/\/admin\/login$/)

    // Le nouveau mot de passe est accepté à la connexion (l'ancien est vérifié refusé en intégration)
    await otherPage.getByLabel('Adresse email').fill(ADMIN_EMAIL)
    await otherPage.getByLabel('Mot de passe').fill(updatedPassword)
    await otherPage.getByRole('button', { name: 'Se connecter' }).click()
    await expect(otherPage).toHaveURL(/\/admin$/)
    await otherContext.close()

    // Restaurer le mot de passe initial et mettre à jour .admin-auth.json pour les suites suivantes
    await page.getByLabel('Mot de passe actuel').fill(updatedPassword)
    await page.getByLabel('Nouveau mot de passe', { exact: true }).fill(initialPassword)
    await page.getByLabel('Confirmer le nouveau mot de passe').fill(initialPassword)
    await page.getByRole('button', { name: 'Changer le mot de passe' }).click()
    await expect(passwordSection.getByRole('status')).toContainText('Mot de passe modifié.')
    await context.storageState({ path: 'test-results/.admin-auth.json' })
  })
})
