'use client'

/**
 * Dernier filet de sécurité (erreur dans le layout racine). Ce fichier
 * remplace tout le document : il ne reçoit ni les styles globaux ni les
 * polices, d'où les styles en ligne.
 */
export default function GlobalError({ retry }: { error: unknown; retry: () => void }) {
  return (
    <html lang="fr">
      <body style={{ margin: 0, minHeight: '100svh', display: 'grid', placeItems: 'center', background: '#F4EDE2', color: '#1d2f24', fontFamily: 'system-ui, sans-serif', padding: 24 }}>
        <title>Erreur · LeenaGlow</title>
        <main style={{ maxWidth: 520, textAlign: 'center' }}>
          <h1 style={{ fontFamily: 'Georgia, serif', fontWeight: 400, fontSize: 40, margin: '0 0 12px' }}>Un problème est survenu.</h1>
          <p style={{ color: '#5e6c62' }}>Le site n&apos;a pas pu s&apos;afficher. Réessayez dans un instant.</p>
          <button
            type="button"
            onClick={() => retry()}
            style={{ marginTop: 16, minHeight: 48, padding: '0 24px', borderRadius: 999, border: 0, background: '#24402F', color: '#FFFDF9', fontWeight: 700, cursor: 'pointer' }}
          >
            Réessayer
          </button>
        </main>
      </body>
    </html>
  )
}
