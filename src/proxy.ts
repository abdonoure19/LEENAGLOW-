import { NextResponse, type NextRequest } from 'next/server'
import { isActiveBrandSlug } from '@/lib/db/queries/brand-slugs'

/*
 * Avec Cache Components, la page commence à être envoyée (statut 200) avant
 * que notFound() ne s'exécute. Pour qu'une marque inconnue ou inactive
 * renvoie un vrai 404 (robots, outils d'analyse), on vérifie le slug ici,
 * avant le rendu (docs Next.js : loading.md « Status codes »).
 */
export const config = { matcher: '/collaborations/:slug' }

export async function proxy(request: NextRequest) {
  const slug = decodeURIComponent(request.nextUrl.pathname.split('/')[2] ?? '')
  if ((await isActiveBrandSlug(slug)) === false) {
    return NextResponse.rewrite(new URL('/page-introuvable', request.url), { status: 404 })
  }
  return NextResponse.next()
}
