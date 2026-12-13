'use client'

import Link from 'next/link'
import { useEffect } from 'react'

/**
 * Erreur inattendue dans une page. Le message technique n'est jamais affiché :
 * seul l'identifiant (digest) est montré pour faire le lien avec les journaux serveur.
 */
export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  const digest = error instanceof Error && 'digest' in error ? String((error as Error & { digest?: string }).digest ?? '') : ''

  useEffect(() => {
    console.error(error)
  }, [error])

  return (
    <main id="contenu" className="band wrap" style={{ minHeight: '70svh', display: 'grid', alignContent: 'center', gap: 24 }}>
      <span className="kick">Erreur</span>
      <h1 style={{ fontSize: 'clamp(40px, 6vw, 80px)' }}>Un problème est survenu.</h1>
      <p className="lead">Le contenu n&apos;a pas pu être chargé. Réessayez dans un instant.</p>
      <p style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
        <button type="button" className="btn btn-primary" onClick={() => retry()}>
          Réessayer
        </button>
        <Link className="btn btn-ghost" href="/">
          Accueil
        </Link>
      </p>
      {digest ? <p style={{ fontSize: 13, color: 'var(--soft)' }}>Référence : {digest}</p> : null}
    </main>
  )
}
