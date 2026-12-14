import { expect, test } from '@playwright/test'
import sharp from 'sharp'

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

test.describe('Phase 5B — Médias & Upload sécurisé', () => {
  test('refuse upload anonyme et upload non-admin', async ({ request, page }) => {
    test.skip(test.info().project.name !== 'desktop', 'Exécuté une fois sur desktop')

    const validPng = await sharp({
      create: { width: 120, height: 120, channels: 3, background: { r: 36, g: 64, b: 47 } },
    })
      .png()
      .toBuffer()

    // 1. Anonyme -> 401
    const anonRes = await request.post('/api/admin/upload', {
      multipart: {
        kind: 'logo',
        file: { name: 'logo.png', mimeType: 'image/png', buffer: validPng },
      },
    })
    expect(anonRes.status()).toBe(401)

    // 2. Compte sans rôle admin -> 403
    const loginRes = await page.request.post('/api/auth/sign-in/email', {
      data: { email: USER_EMAIL, password: getUserPassword() },
    })
    expect(loginRes.status()).toBe(200)

    const userRes = await page.request.post('/api/admin/upload', {
      multipart: {
        kind: 'logo',
        file: { name: 'logo.png', mimeType: 'image/png', buffer: validPng },
      },
    })
    expect(userRes.status()).toBe(403)
  })

  test('upload admin valide, rejet des fichiers malveillants, anti-traversal et suppression', async ({ page, request }) => {
    test.skip(test.info().project.name !== 'desktop', 'Exécuté une fois sur desktop')

    // Connexion admin
    await page.goto('/admin/login')
    await page.getByLabel('Adresse email').fill(ADMIN_EMAIL)
    await page.getByLabel('Mot de passe').fill(getAdminPassword())
    await page.getByRole('button', { name: 'Se connecter' }).click()
    await expect(page).toHaveURL(/\/admin$/)

    const validPng = await sharp({
      create: { width: 800, height: 1200, channels: 3, background: { r: 156, g: 191, b: 159 } },
    })
      .png()
      .toBuffer()

    // Upload valide -> 201 WebP, sans fuite de chemin local
    const okRes = await page.request.post('/api/admin/upload', {
      multipart: {
        kind: 'thumbnail',
        file: { name: 'miniature.png', mimeType: 'image/png', buffer: validPng },
      },
    })
    expect(okRes.status()).toBe(201)
    const body = (await okRes.json()) as { url: string; width: number; height: number; contentType: string }
    expect(body.url).toMatch(/^\/api\/media\/thumbnails\/[0-9a-f-]{36}\.webp$/)
    expect(body.url).not.toContain('.uploads')
    expect(body.contentType).toBe('image/webp')

    // Lecture via GET /api/media/[...path]
    const mediaRes = await request.get(body.url)
    expect(mediaRes.status()).toBe(200)
    expect(mediaRes.headers()['content-type']).toBe('image/webp')
    expect(mediaRes.headers()['x-content-type-options']).toBe('nosniff')

    // Rejet faux .jpg (.exe)
    const fakeJpgRes = await page.request.post('/api/admin/upload', {
      multipart: {
        kind: 'logo',
        file: {
          name: 'evil.jpg',
          mimeType: 'image/jpeg',
          buffer: Buffer.from('MZ\x90\x00fake-executable-bytes'),
        },
      },
    })
    expect(fakeJpgRes.status()).toBe(400)

    // Rejet SVG
    const svgRes = await page.request.post('/api/admin/upload', {
      multipart: {
        kind: 'logo',
        file: {
          name: 'logo.svg',
          mimeType: 'image/svg+xml',
          buffer: Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>'),
        },
      },
    })
    expect(svgRes.status()).toBe(400)

    // Rejet image corrompue
    const corruptRes = await page.request.post('/api/admin/upload', {
      multipart: {
        kind: 'thumbnail',
        file: { name: 'corrupt.png', mimeType: 'image/png', buffer: validPng.subarray(0, 24) },
      },
    })
    expect(corruptRes.status()).toBe(400)

    // Anti path-traversal et média inexistant -> 404
    expect((await request.get('/api/media/..%2F..%2F.env')).status()).toBe(404)
    expect((await request.get('/api/media/thumbnails/00000000-0000-0000-0000-000000000000.webp')).status()).toBe(404)

    // Suppression contrôlée -> 200, puis média inaccessible (404)
    const delRes = await page.request.delete('/api/admin/upload', {
      data: { url: body.url },
    })
    expect(delRes.status()).toBe(200)
    expect((await request.get(body.url)).status()).toBe(404)
  })
})
