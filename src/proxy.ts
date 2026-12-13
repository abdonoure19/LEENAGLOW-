import { getSessionCookie } from 'better-auth/cookies'
import { NextResponse, type NextRequest } from 'next/server'
import { isActiveBrandSlug } from '@/lib/db/queries/brand-slugs'

/*
 * 1. Marques (/collaborations/:slug) : avec Cache Components, la page commence
 *    à être envoyée (statut 200) avant que notFound() ne s'exécute. On renvoie
 *    donc un vrai 404 ici avant le rendu.
 * 2. Administration (/admin, /admin/:path*) : redirection optimiste de confort
 *    si aucun cookie de session n'est présent. Ce proxy ne constitue JAMAIS une
 *    barrière de sécurité : chaque layout, page, Server Action et requête admin
 *    vérifie la session en base et le rôle `admin` côté serveur via `requireAdmin()`.
 */
export const config = { matcher: ['/collaborations/:slug', '/admin', '/admin/:path*'] }

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl

  if (pathname.startsWith('/collaborations/')) {
    const slug = decodeURIComponent(pathname.split('/')[2] ?? '')
    if ((await isActiveBrandSlug(slug)) === false) {
      return NextResponse.rewrite(new URL('/page-introuvable', request.url), { status: 404 })
    }
    return NextResponse.next()
  }

  if (pathname === '/admin' || pathname.startsWith('/admin/')) {
    if (pathname === '/admin/login') {
      return NextResponse.next()
    }
    const proxyDisabledForTest =
      process.env.E2E_FIXTURES === '1' && process.env.E2E_DISABLE_ADMIN_PROXY === '1'
    if (!proxyDisabledForTest && !getSessionCookie(request)) {
      return NextResponse.redirect(new URL('/admin/login', request.url))
    }
    return NextResponse.next()
  }

  return NextResponse.next()
}
