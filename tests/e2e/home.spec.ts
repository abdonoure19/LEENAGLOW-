import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'

/*
 * Base e2e : seed officiel + données « TEST … » (scripts/e2e-fixtures.ts).
 * Biova y est désactivée ; un brouillon et un contenu de Biova existent
 * mais ne doivent jamais apparaître.
 */

async function openHome(page: Page) {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
  const response = await page.goto('/')
  expect(response?.status()).toBe(200)
  return { response, errors }
}

test.describe('page d’accueil', () => {
  test('se charge avec les données de la base, sans erreur', async ({ page }) => {
    const { response, errors } = await openHome(page)
    await expect(page).toHaveTitle('LeenaGlow – Créatrice UGC skincare et maquillage en Algérie')
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(/Leena\s*Glow/)
    await expect(page.locator('#audience')).toContainText('22,3 K')
    await expect(page.locator('#audience')).toContainText('461,4 K')
    await expect(page.locator('#audience')).toContainText('13 décembre 2026')

    const headers = response!.headers()
    expect(headers['content-security-policy']).toContain("frame-ancestors 'none'")
    expect(headers['x-content-type-options']).toBe('nosniff')
    expect(headers['x-powered-by']).toBeUndefined()

    await page.waitForLoadState('networkidle')
    expect(errors).toEqual([])
  })

  test('n’affiche que les marques actives', async ({ page }) => {
    await openHome(page)
    const list = page.locator('#collaborations ul')
    await expect(list.getByRole('listitem')).toHaveCount(9)
    await expect(list).toContainText('Bissane Lab')
    await expect(list).not.toContainText('Biova')
  })

  test('aucun lien interne cassé (ancres présentes)', async ({ page }) => {
    await openHome(page)
    const anchors = await page.locator('a[href^="/#"]').evaluateAll((els) => [...new Set(els.map((e) => e.getAttribute('href')!.slice(2)))])
    for (const id of anchors) await expect(page.locator(`[id="${id}"]`), `ancre #${id}`).toHaveCount(1)
  })

  test('lien d’évitement au clavier', async ({ page, isMobile }) => {
    test.skip(isMobile, 'clavier : desktop')
    await openHome(page)
    await page.keyboard.press('Tab')
    const skip = page.getByRole('link', { name: 'Aller au contenu' })
    await expect(skip).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(page.locator('#contenu')).toBeFocused()
  })
})

test.describe('portfolio', () => {
  test('montre uniquement les contenus publiés de marques actives', async ({ page }) => {
    await openHome(page)
    const rail = page.getByRole('region', { name: /Contenus du portfolio/ })
    await expect(rail.locator('article')).toHaveCount(4)
    await expect(rail).not.toContainText('TEST Brouillon')
    await expect(rail).not.toContainText('TEST Marque désactivée')
    await expect(rail.getByText('Visuel provisoire').first()).toBeVisible()

    const first = rail.getByRole('link').first()
    await expect(first).toHaveAttribute('target', '_blank')
    await expect(first).toHaveAttribute('rel', 'noopener noreferrer')
    await expect(first).toHaveAttribute('href', /^https:\/\/www\.instagram\.com\//)
  })

  test('filtre par catégorie', async ({ page }) => {
    await openHome(page)
    const filters = page.getByRole('group', { name: 'Filtrer par catégorie' })
    const rail = page.getByRole('region', { name: /Contenus du portfolio/ })
    await filters.getByRole('button', { name: /Maquillage/ }).click()
    await expect(filters.getByRole('button', { name: /Maquillage/ })).toHaveAttribute('aria-pressed', 'true')
    await expect(rail.locator('article')).toHaveCount(1)
    await expect(rail).toContainText('TEST Rouge à lèvres')
    await filters.getByRole('button', { name: /Skincare/ }).click()
    await expect(rail.locator('article')).toHaveCount(2)
    await filters.getByRole('button', { name: /Tout/ }).click()
    await expect(rail.locator('article')).toHaveCount(4)
  })
})

test.describe('brief', () => {
  test('bloque un brief incomplet et explique pourquoi', async ({ page }) => {
    await openHome(page)
    let opened = false
    page.context().on('page', () => (opened = true))
    const brief = page.locator('#brief')
    await brief.getByRole('link', { name: /Envoyer sur WhatsApp/ }).click()
    await expect(brief.getByText('Indiquez le nom de votre marque.')).toBeVisible()
    await expect(brief.getByLabel(/Nom de la marque/)).toBeFocused()
    await expect(brief.getByLabel(/Nom de la marque/)).toHaveAttribute('aria-invalid', 'true')
    await expect(brief.locator('p[role="status"]')).toContainText('incomplet')
    expect(opened).toBe(false)
    await expect(page).toHaveURL(/\/$/)
  })

  test('prépare un lien WhatsApp avec le brief complet', async ({ page }) => {
    await page.context().route('https://wa.me/**', (route) => route.fulfill({ status: 200, body: 'ok' }))
    await openHome(page)
    const brief = page.locator('#brief')
    await brief.getByLabel(/Nom de la marque/).fill('Marque Test')
    await brief.getByLabel('Votre nom').fill('Sarah')
    await brief.getByText('Unboxing', { exact: true }).click()
    await brief.getByRole('button', { name: 'Un contenu de plus' }).click()
    await expect(brief.locator('pre')).toContainText('Marque : Marque Test')
    await expect(brief.locator('pre')).toContainText('Contenus : Vidéo avec voix off, Unboxing')
    await expect(brief.locator('pre')).toContainText('Quantité : 3 contenus')

    const link = brief.getByRole('link', { name: /Envoyer sur WhatsApp/ })
    const href = await link.getAttribute('href')
    expect(href).toMatch(/^https:\/\/wa\.me\/213674133175\?text=/)
    expect(decodeURIComponent(href!.split('text=')[1]!)).toContain('Marque : Marque Test')

    const [popup] = await Promise.all([page.waitForEvent('popup'), link.click()])
    expect(popup.url()).toContain('wa.me/213674133175')
    await expect(brief.locator('p[role="status"]')).toContainText('WhatsApp s’ouvre')
  })
})

test.describe('menu mobile', () => {
  test('s’ouvre, piège le reste de la page et se ferme avec Échap', async ({ page, isMobile }) => {
    test.skip(!isMobile, 'mobile uniquement')
    await openHome(page)
    const button = page.getByRole('button', { name: 'Ouvrir le menu' })
    await button.click()
    await expect(page.getByRole('button', { name: 'Fermer le menu' })).toHaveAttribute('aria-expanded', 'true')
    await expect(page.locator('main')).toHaveAttribute('inert', '')
    await expect(page.locator('#menu-principal').getByRole('link', { name: 'Accueil' })).toBeFocused()
    await page.keyboard.press('Escape')
    await expect(page.getByRole('button', { name: 'Ouvrir le menu' })).toBeFocused()
    await expect(page.locator('main')).not.toHaveAttribute('inert', '')

    await page.getByRole('button', { name: 'Ouvrir le menu' }).click()
    await page.locator('#menu-principal').getByRole('link', { name: 'FAQ' }).click()
    await expect(page).toHaveURL(/#faq$/)
    await expect(page.getByRole('button', { name: 'Ouvrir le menu' })).toHaveAttribute('aria-expanded', 'false')
  })

  test('aucun débordement horizontal', async ({ page }) => {
    await openHome(page)
    const { scroll, inner } = await page.evaluate(() => ({ scroll: document.documentElement.scrollWidth, inner: window.innerWidth }))
    expect(scroll).toBeLessThanOrEqual(inner)
  })
})

test.describe('accessibilité', () => {
  for (const colorScheme of ['light', 'dark'] as const) {
    test(`aucune violation axe critique ou sérieuse (${colorScheme})`, async ({ page }) => {
      await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' })
      await openHome(page)
      const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze()
      const blocking = results.violations.filter((v) => v.impact === 'critical' || v.impact === 'serious')
      const summary = blocking.map((v) => `${v.id} (${v.impact}) : ${v.nodes.slice(0, 3).map((n) => n.target.join(' ')).join(' | ')}`)
      expect(summary, summary.join('\n')).toEqual([])
    })
  }

  test('contenu complet visible avec « mouvement réduit »', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await openHome(page)
    await expect(page.getByRole('link', { name: /Envoyer un brief/ })).toBeVisible()
    const hidden = await page.locator('[data-reveal], [data-hero-intro], [data-hero-pill]').evaluateAll((els) =>
      els.filter((e) => Number(getComputedStyle(e).opacity) < 1).length,
    )
    expect(hidden).toBe(0)
  })
})

test.describe('captures', () => {
  const widths = [1440, 1280, 768, 390, 360]
  for (const width of widths) {
    for (const colorScheme of ['light', 'dark'] as const) {
      test(`page complète ${width}px ${colorScheme}`, async ({ page, isMobile }, info) => {
        test.skip(isMobile, 'captures faites depuis le projet desktop')
        await page.setViewportSize({ width, height: 900 })
        await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' })
        await openHome(page)
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
        expect(overflow, 'débordement horizontal').toBeLessThanOrEqual(0)
        await page.screenshot({ path: info.outputPath(`accueil-${width}-${colorScheme}.png`), fullPage: true })
      })
    }
  }
})
