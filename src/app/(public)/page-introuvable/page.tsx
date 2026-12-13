import { notFound } from 'next/navigation'

/**
 * Cible interne des réécritures 404 du proxy (src/proxy.ts) : rend la page
 * « introuvable » du site avec le vrai code HTTP 404.
 */
export default function PageIntrouvable() {
  notFound()
}
