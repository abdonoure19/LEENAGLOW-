import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'

/*
 * Pages de collaboration sur la base e2e (scripts/e2e-fixtures.ts) :
 * - Bissane Lab : description TEST, un contenu de chaque type + un brouillon ;
 * - Biova : désactivée ;
 * - Glow Me : active, sans contenu ;
 * - « TEST Marque ajoutée » : créée après le build (page non pré-générée).
 */

const BISSANE = '/collaborations/bissane-lab'

async function open(page: Page, path: string, status = 200) {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => m.type() === 'error' && !/404/.test(m.text()) && errors.push(m.text()))
  const response = await page.goto(path)
  expect(response?.status()).toBe(status)
  return { response, errors }
}

async function noOverflow(page: Page) {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
  expect(overflow, 'débordement horizontal').toBeLessThanOrEqual(0)
}

test.describe('page /collaborations', () => {
  test('liste les marques actives avec un lien vers chaque page', async ({ page }) => {
    const { errors } = await open(page, '/collaborations')
    await expect(page).toHaveTitle('Collaborations · LeenaGlow')
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Les marques qui m’ont confié')
    const cards = page.getByRole('main').getByRole('list').last().getByRole('listitem')
    await expect(cards).toHaveCount(9)
    await expect(page.getByRole('main')).not.toContainText('Biova')
    await expect(page.getByRole('link', { name: /Bissane Lab/ })).toHaveAttribute('href', BISSANE)
    await expect(page.getByRole('link', { name: /Bissane Lab/ })).toContainText('6 contenus publiés')
    await expect(page.getByRole('link', { name: /Glow Me/ })).toContainText('Contenus à venir')
    // Le menu signale la section courante.
    if (!test.info().project.name.includes('mobile')) {
      await expect(page.getByRole('banner').getByRole('link', { name: 'Collaborations', exact: true })).toHaveAttribute('aria-current', 'page')
    }
    await noOverflow(page)
    expect(errors).toEqual([])
  })
})

test.describe('page marque', () => {
  test('affiche identité et contenus publiés, groupés par type', async ({ page }) => {
    const { errors } = await open(page, BISSANE)
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Bissane Lab')
    await expect(page.getByRole('main')).toContainText('TEST Marque de soins')
    await expect(page.getByRole('navigation', { name: 'Fil d’Ariane' })).toContainText('Accueil')
    const sections = page.locator('main section[id] h2')
    await expect(sections).toHaveText(['Reels Instagram', 'Stories et Highlights', 'Vidéos TikTok', 'Photos UGC', 'Unboxing'])
    await expect(page.locator('#stories article')).toHaveCount(2)
    await expect(page.locator('#reels')).toContainText('TEST Routine du soir')
    await expect(page.locator('#unboxing')).toContainText('TEST Unboxing colis')
    // Brouillons et contenus d'autres marques : jamais visibles.
    await expect(page.getByRole('main')).not.toContainText('Brouillon')
    await expect(page.getByRole('main')).not.toContainText('TEST Marque désactivée')
    await expect(page.getByRole('main')).not.toContainText('TEST Rouge à lèvres')
    // Sans miniature : visuel provisoire clairement signalé.
    await expect(page.locator('#tiktok').getByText('Visuel provisoire')).toBeVisible()
    await noOverflow(page)
    expect(errors).toEqual([])
  })

  test('liens externes : publication d’origine dans un nouvel onglet', async ({ page }) => {
    await open(page, BISSANE)
    const tiktok = page.locator('#tiktok a').first()
    await expect(tiktok).toHaveAttribute('href', 'https://www.tiktok.com/@leenacontentcreator/video/2')
    await expect(tiktok).toHaveAttribute('target', '_blank')
    await expect(tiktok).toHaveAttribute('rel', 'noopener noreferrer')
    // Photo UGC sans lien : carte non cliquable, pas de faux lien.
    await expect(page.locator('#photos article a')).toHaveCount(0)
    await expect(page.locator('#photos')).toContainText('TEST Photo UGC')
  })

  test('marque active sans contenu : état vide soigné', async ({ page }) => {
    await open(page, '/collaborations/glow-me')
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Glow Me')
    await expect(page.getByText('Les contenus de cette collaboration arrivent bientôt.')).toBeVisible()
    await expect(page.locator('main section[id]')).toHaveCount(0)
    await expect(page.getByRole('link', { name: /Instagram/ }).first()).toHaveAttribute('target', '_blank')
  })

  test('marque inactive, inconnue ou slug invalide : vraie 404', async ({ page, request }) => {
    for (const path of ['/collaborations/biova', '/collaborations/inconnue', '/collaborations/Mauvais_Slug', '/collaborations/%3Cscript%3E']) {
      const res = await request.get(path)
      expect(res.status(), path).toBe(404)
      expect(await res.text(), path).toContain('noindex')
    }
    // Pas d'image de partage pour une marque inactive ou inconnue.
    // Chemin réel de l'image (suffixe propre au build), pris sur une marque active.
    const html = await (await request.get('/collaborations/glow-me')).text()
    const ogPath = new URL(html.match(/<meta property="og:image" content="([^"]+)"/)![1]!.replaceAll('&amp;', '&')).pathname
    expect((await request.get(ogPath)).status()).toBe(200)
    for (const slug of ['biova', 'inconnue']) {
      const res = await request.get(ogPath.replace('/glow-me/', `/${slug}/`))
      expect(res.status(), slug).toBe(404)
    }
    await open(page, '/collaborations/biova', 404)
    await expect(page.getByRole('main')).not.toContainText('Biova')
    await expect(page.getByRole('link', { name: /Revenir à l.accueil/ })).toBeVisible()
  })

  test('marque créée après le build : générée à la première visite', async ({ request }) => {
    const first = await request.get('/collaborations/test-marque-ajoutee')
    expect(first.status()).toBe(200)
    expect(await first.text()).toContain('TEST Reel marque ajoutée')
    const second = await request.get('/collaborations/test-marque-ajoutee')
    expect(second.status()).toBe(200)
  })

  test('pages pré-générées servies depuis le cache, avec revalidation', async ({ request }) => {
    for (const path of ['/collaborations', BISSANE]) {
      const res = await request.get(path)
      expect(res.headers()['cache-control'], path).toMatch(/s-maxage=3600/)
      expect(res.headers()['x-nextjs-prerender'], path).toBeTruthy()
    }
  })
})

test.describe('partage et métadonnées', () => {
  const bots = ['WhatsApp/2.24.1.0 A', 'facebookexternalhit/1.1 (+http://www.facebook.com/externalhit_uatext.php)', 'Twitterbot/1.0']

  for (const ua of bots) {
    test(`balises Open Graph dans le HTML, sans JavaScript (${ua.split('/')[0]})`, async ({ request }) => {
      const res = await request.get(BISSANE, { headers: { 'user-agent': ua } })
      expect(res.status()).toBe(200)
      const head = (await res.text()).split('</head>')[0]!
      const meta = (prop: string) => head.match(new RegExp(`<meta (?:property|name)="${prop}" content="([^"]*)"`))?.[1]
      expect(head).toContain('<title>Collaboration Bissane Lab · LeenaGlow</title>')
      expect(meta('og:title')).toBe('Collaboration Bissane Lab · LeenaGlow')
      expect(meta('og:description')).toContain('TEST Marque de soins')
      expect(meta('og:url')).toBe('http://127.0.0.1:3100/collaborations/bissane-lab')
      expect(meta('og:type')).toBe('website')
      expect(meta('og:locale')).toBe('fr_FR')
      expect(meta('twitter:card')).toBe('summary_large_image')
      expect(head).toContain('<link rel="canonical" href="http://127.0.0.1:3100/collaborations/bissane-lab"/>')
      const image = meta('og:image')
      expect(image).toMatch(/^http:\/\/127\.0\.0\.1:3100\/collaborations\/bissane-lab\/opengraph-image/)
      expect(meta('og:image:width')).toBe('1200')
      const img = await request.get(image!.replaceAll('&amp;', '&'), { headers: { 'user-agent': ua } })
      expect(img.status()).toBe(200)
      expect(img.headers()['content-type']).toBe('image/png')
      expect((await img.body()).byteLength).toBeGreaterThan(10_000)
    })
  }

  test('métadonnées propres à chaque page', async ({ request }) => {
    const pages = [
      { path: '/collaborations', title: 'Collaborations · LeenaGlow', image: '/og-image.png' },
      { path: '/collaborations/glow-me', title: 'Collaboration Glow Me · LeenaGlow', image: '/collaborations/glow-me/opengraph-image' },
    ]
    for (const p of pages) {
      const head = (await (await request.get(p.path)).text()).split('</head>')[0]!
      expect(head, p.path).toContain(`<title>${p.title}</title>`)
      expect(head, p.path).toContain(`<link rel="canonical" href="http://127.0.0.1:3100${p.path}"/>`)
      expect(head, p.path).toContain(`<meta property="og:image" content="http://127.0.0.1:3100${p.image}`)
      expect(head, p.path).toMatch(/<meta name="description" content="[^"]{40,}"/)
    }
    const glow = await (await request.get('/collaborations/glow-me')).text()
    expect(glow).toContain('Glow Me, marque partenaire de Leena')
    expect(glow).toContain('"@type":"BreadcrumbList"')
  })
})

test.describe('sitemap et robots', () => {
  test('sitemap : marques actives seulement', async ({ request }) => {
    const res = await request.get('/sitemap.xml')
    expect(res.status()).toBe(200)
    const xml = await res.text()
    expect(xml).toContain('<loc>http://127.0.0.1:3100/collaborations</loc>')
    expect(xml).toContain('<loc>http://127.0.0.1:3100/collaborations/bissane-lab</loc>')
    expect(xml).not.toContain('/collaborations/biova')
    expect(xml).not.toContain('/admin')
  })

  test('robots : /admin exclu, sitemap annoncé', async ({ request }) => {
    const txt = await (await request.get('/robots.txt')).text()
    expect(txt).toContain('Disallow: /admin')
    expect(txt).toContain('Sitemap: http://127.0.0.1:3100/sitemap.xml')
  })
})

test.describe('navigation', () => {
  test('accueil → collaborations → marque → marque suivante → retour', async ({ page, isMobile }) => {
    await open(page, '/')
    await page.locator('#collaborations').getByRole('link', { name: /Voir toutes les collaborations/ }).click()
    await expect(page).toHaveURL(/\/collaborations$/)
    await page.getByRole('link', { name: /Bissane Lab/ }).click()
    await expect(page).toHaveURL(/\/collaborations\/bissane-lab$/)
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Bissane Lab')
    const others = page.getByRole('navigation', { name: 'Autres collaborations' })
    const next = others.locator('a[rel="next"]')
    const nextName = (await next.locator('b').textContent())!.trim()
    await next.click()
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(nextName)
    await page.getByRole('navigation', { name: 'Fil d’Ariane' }).getByRole('link', { name: 'Collaborations' }).click()
    await expect(page).toHaveURL(/\/collaborations$/)
    if (!isMobile) {
      await page.getByRole('banner').getByRole('link', { name: 'Accueil', exact: true }).click()
      await expect(page).toHaveURL(/\/(#accueil)?$/)
    }
  })

  test('liens marque depuis l’accueil (marques et portfolio)', async ({ page }) => {
    await open(page, '/')
    await expect(page.locator('#collaborations').getByRole('link', { name: /Bissane Lab/ })).toHaveAttribute('href', BISSANE)
    await expect(page.locator('#portfolio').getByRole('link', { name: /Collaboration Bissane Lab/ }).first()).toHaveAttribute('href', BISSANE)
  })
})

test.describe('accessibilité des pages de collaboration', () => {
  for (const path of ['/collaborations', BISSANE, '/collaborations/glow-me']) {
    for (const colorScheme of ['light', 'dark'] as const) {
      test(`axe ${path} (${colorScheme})`, async ({ page }) => {
        await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' })
        await open(page, path)
        const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze()
        const blocking = results.violations.filter((v) => v.impact === 'critical' || v.impact === 'serious')
        const summary = blocking.map((v) => `${v.id} (${v.impact}) : ${v.nodes.slice(0, 3).map((n) => n.target.join(' ')).join(' | ')}`)
        expect(summary, summary.join('\n')).toEqual([])
      })
    }
  }

  test('contenu visible avec « mouvement réduit »', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await open(page, BISSANE)
    const hidden = await page.locator('[data-reveal]').evaluateAll((els) => els.filter((e) => Number(getComputedStyle(e).opacity) < 1).length)
    expect(hidden).toBe(0)
  })
})

test.describe('captures collaborations', () => {
  const shots = [
    { name: 'collaborations', path: '/collaborations' },
    { name: 'marque-bissane', path: BISSANE },
    { name: 'marque-vide', path: '/collaborations/glow-me' },
  ]
  for (const width of [1440, 768, 390]) {
    for (const shot of shots) {
      test(`${shot.name} ${width}px`, async ({ page, isMobile }, info) => {
        test.skip(isMobile, 'captures faites depuis le projet desktop')
        await page.setViewportSize({ width, height: 900 })
        await page.emulateMedia({ reducedMotion: 'reduce' })
        await open(page, shot.path)
        await noOverflow(page)
        await page.screenshot({ path: info.outputPath(`${shot.name}-${width}.png`), fullPage: true })
      })
    }
  }
  test('marque-bissane 1440px sombre', async ({ page, isMobile }, info) => {
    test.skip(isMobile, 'captures faites depuis le projet desktop')
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.emulateMedia({ colorScheme: 'dark', reducedMotion: 'reduce' })
    await open(page, BISSANE)
    await page.screenshot({ path: info.outputPath('marque-bissane-1440-dark.png'), fullPage: true })
  })
})
