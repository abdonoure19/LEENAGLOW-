import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'

const ADMIN_EMAIL = 'e2e-admin@leenaglow.test'
const USER_EMAIL = 'e2e-user@leenaglow.test'

function getAdminPassword(): string {
  const pwd = process.env.E2E_ADMIN_PASSWORD
  if (!pwd) throw new Error('E2E_ADMIN_PASSWORD manquant dans l’environnement de test.')
  return pwd
}

function getUserPassword(): string {
  const pwd = process.env.E2E_USER_PASSWORD
  if (!pwd) throw new Error('E2E_USER_PASSWORD manquant dans l’environnement de test.')
  return pwd
}

test.describe('sécurité et socle /admin', () => {
  test('redirige un visiteur anonyme et un cookie forgé vers /admin/login', async ({ page, context }) => {
    await page.goto('/admin')
    await expect(page).toHaveURL(/\/admin\/login$/)

    await context.addCookies([
      {
        name: 'better-auth.session_token',
        value: 'forged-token-value.invalid-signature',
        domain: '127.0.0.1',
        path: '/',
      },
    ])
    await page.goto('/admin')
    await expect(page).toHaveURL(/\/admin\/login$/)
  })

  test('refuse l’inscription publique directe sur /api/auth/sign-up/email', async ({ request }) => {
    const res = await request.post('/api/auth/sign-up/email', {
      data: {
        email: 'intruder@leenaglow.test',
        password: 'IntruderPassword!2026',
        name: 'Intruder',
      },
    })
    expect(res.ok()).toBe(false)
    expect(res.status()).toBeGreaterThanOrEqual(400)
  })

  test('refuse l’accès à /admin pour un compte sans rôle admin', async ({ page }) => {
    await page.goto('/admin/login')
    await page.getByLabel('Adresse email').fill(USER_EMAIL)
    await page.getByLabel('Mot de passe').fill(getUserPassword())
    await page.getByRole('button', { name: 'Se connecter' }).click()

    // Même avec une session authentifiée, le rôle 'user' est rejeté par requireAdminOrRedirect().
    await expect(page).toHaveURL(/\/admin\/login$/)
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Connexion')
  })

  test('connexion admin, vue d’ensemble §7.4, déconnexion et retour arrière bloqué', async ({ page }) => {
    await page.goto('/admin/login')
    await expect(page.locator('a[href*="sign-up"], a[href*="register"]')).toHaveCount(0)

    await page.getByLabel('Adresse email').fill(ADMIN_EMAIL)
    await page.getByLabel('Mot de passe').fill(getAdminPassword())
    await page.getByRole('button', { name: 'Se connecter' }).click()

    await expect(page).toHaveURL(/\/admin$/)
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Vue d’ensemble')

    const main = page.getByRole('main')
    await expect(main).toContainText('Abonnés Instagram')
    await expect(main).toContainText('22,3')
    await expect(main).toContainText('Abonnés TikTok')
    await expect(main).toContainText(/9\s895/)
    await expect(main).toContainText('J’aime TikTok')
    await expect(main).toContainText('283,1')
    await expect(main).toContainText('Vidéo la plus vue')
    await expect(main).toContainText('461,4')
    await expect(main).toContainText('Marques actives')
    await expect(main).toContainText('Contenus publiés')
    await expect(main).toContainText('Dernière mise à jour des stats')
    await expect(main).toContainText('13 décembre 2026')
    await expect(main).toContainText('Voir les collaborations')

    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
    expect(overflow).toBeLessThanOrEqual(0)

    if (test.info().project.name === 'desktop') {
      await page.screenshot({ path: 'test-results/admin-overview-1440.png', fullPage: true })
    } else {
      await page.screenshot({ path: 'test-results/admin-overview-mobile.png', fullPage: true })
    }

    // Déconnexion : sur mobile, ouvrir d'abord le menu latéral.
    if (test.info().project.name.includes('mobile')) {
      await page.getByRole('button', { name: 'Menu' }).click()
    }
    await page.getByRole('button', { name: 'Déconnexion' }).click()
    await expect(page).toHaveURL(/\/admin\/login$/)

    // Retour arrière ou accès direct : impossible après déconnexion.
    await page.goBack()
    await expect(page).toHaveURL(/\/admin\/login$/)
    await page.goto('/admin')
    await expect(page).toHaveURL(/\/admin\/login$/)
  })

  test('en-têtes noindex/no-store et absence du sitemap', async ({ request }) => {
    const loginRes = await request.get('/admin/login')
    expect(loginRes.status()).toBe(200)
    expect(loginRes.headers()['x-robots-tag']).toContain('noindex')
    expect(loginRes.headers()['cache-control']).toContain('no-store')
    const html = await loginRes.text()
    expect(html).toContain('noindex')

    const sitemapRes = await request.get('/sitemap.xml')
    expect(sitemapRes.status()).toBe(200)
    expect(await sitemapRes.text()).not.toContain('/admin')

    const robotsRes = await request.get('/robots.txt')
    expect(robotsRes.status()).toBe(200)
    expect(await robotsRes.text()).toContain('/admin')
  })

  test('accessibilité axe-core sur /admin/login et /admin', async ({ page }) => {
    await page.goto('/admin/login')
    const loginAxe = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze()
    expect(loginAxe.violations.filter((v) => v.impact === 'critical' || v.impact === 'serious')).toEqual([])

    if (test.info().project.name === 'desktop') {
      await page.screenshot({ path: 'test-results/admin-login-1440.png', fullPage: true })
    }

    await page.getByLabel('Adresse email').fill(ADMIN_EMAIL)
    await page.getByLabel('Mot de passe').fill(getAdminPassword())
    await page.getByRole('button', { name: 'Se connecter' }).click()
    await expect(page).toHaveURL(/\/admin$/)
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Vue d’ensemble')

    const adminAxe = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze()
    expect(adminAxe.violations.filter((v) => v.impact === 'critical' || v.impact === 'serious')).toEqual([])
  })
})

test.describe('erreurs génériques et limitation de débit (exécuté en dernier)', () => {
  test('message générique identique et blocage HTTP 429 à la 6e tentative (même avec X-Forwarded-For)', async ({
    page,
    request,
  }) => {
    test.skip(test.info().project.name !== 'mobile', 'Exécuté en fin de suite sur mobile pour ne pas bloquer les tests précédents')

    await page.goto('/admin/login')
    await page.getByLabel('Adresse email').fill(ADMIN_EMAIL)
    await page.getByLabel('Mot de passe').fill('MauvaisMotDePasse!123')
    await page.getByRole('button', { name: 'Se connecter' }).click()
    const alert = page.locator('form [role="alert"]')
    await expect(alert).toHaveText('Email ou mot de passe incorrect.')
    const wrongPwdAlert = await alert.textContent()

    await page.getByLabel('Adresse email').fill('inconnu@leenaglow.test')
    await page.getByLabel('Mot de passe').fill('MauvaisMotDePasse!123')
    await page.getByRole('button', { name: 'Se connecter' }).click()
    await expect(alert).toHaveText('Email ou mot de passe incorrect.')
    const unknownEmailAlert = await alert.textContent()

    expect(wrongPwdAlert).toBe('Email ou mot de passe incorrect.')
    expect(unknownEmailAlert).toBe(wrongPwdAlert)

    // 4 tentatives supplémentaires avec X-Forwarded-For falsifiés différents -> la 6e globale doit renvoyer 429.
    let blocked = false
    for (let i = 0; i < 6; i++) {
      const res = await request.post('/api/auth/sign-in/email', {
        headers: {
          'x-forwarded-for': `203.0.113.${10 + i}`,
        },
        data: {
          email: ADMIN_EMAIL,
          password: 'MauvaisMotDePasse!123',
        },
      })
      if (res.status() === 429) {
        blocked = true
        break
      }
    }
    expect(blocked).toBe(true)
  })
})
