import { expect, test } from '@playwright/test'

test.describe('sécurité /admin sans proxy (E2E_DISABLE_ADMIN_PROXY=1)', () => {
  test('refuse l’accès à /admin même lorsque le proxy est désactivé', async ({ page, request }) => {
    test.skip(
      process.env.E2E_DISABLE_ADMIN_PROXY !== '1',
      'Exécuté uniquement lors de la passe E2E_DISABLE_ADMIN_PROXY=1',
    )

    // Sans proxy, la requête atteint directement le Server Component /admin :
    // avec Cache Components, l'enveloppe Suspense ne contient aucune donnée
    // privée et déclenche la redirection vers /admin/login.
    const res = await request.get('/admin', { maxRedirects: 0 })
    const body = await res.text()
    expect(body).not.toContain('Abonnés Instagram')
    expect(body).not.toContain('Indicateurs clés')
    expect(body).not.toContain('283,1')
    expect(body).toContain('/admin/login')

    await page.goto('/admin')
    await expect(page).toHaveURL(/\/admin\/login$/)
    await expect(page.getByRole('main')).not.toContainText('Abonnés Instagram')

    await page.goto('/admin/marques')
    await expect(page).toHaveURL(/\/admin\/login$/)
    await expect(page.getByRole('main')).not.toContainText('Bissane Lab')

    await page.goto('/admin/portfolio')
    await expect(page).toHaveURL(/\/admin\/login$/)
    await expect(page.getByRole('main')).not.toContainText('TEST Routine du soir')

    await page.goto('/admin/parametres')
    await expect(page).toHaveURL(/\/admin\/login$/)
    await expect(page.getByRole('main')).not.toContainText('Informations publiques')

    // La route d'upload reste protégée par requireAdmin() même sans proxy.
    const uploadRes = await request.post('/api/admin/upload', {
      multipart: {
        kind: 'logo',
        file: { name: 'x.png', mimeType: 'image/png', buffer: Buffer.from('not-an-image') },
      },
    })
    expect(uploadRes.status()).toBe(401)
  })
})
