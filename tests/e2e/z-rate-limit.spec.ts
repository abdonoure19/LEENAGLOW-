import { expect, test } from '@playwright/test'

const ADMIN_EMAIL = 'e2e-admin@leenaglow.test'

test.describe('erreurs génériques et limitation de débit (exécuté en dernier)', () => {
  test('message générique identique et blocage HTTP 429 à la 6e tentative (même avec X-Forwarded-For)', async ({
    page,
    request,
  }) => {
    test.skip(
      test.info().project.name !== 'mobile',
      'Exécuté en toute fin de suite sur mobile pour ne pas bloquer les tests précédents',
    )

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
