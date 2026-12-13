import Link from 'next/link'

export default function NotFound() {
  return (
    <main id="contenu" className="band wrap" style={{ minHeight: '70svh', display: 'grid', alignContent: 'center', gap: 24 }}>
      <span className="kick">Erreur 404</span>
      <h1 style={{ fontSize: 'clamp(44px, 7vw, 96px)' }}>Cette page n&apos;existe pas.</h1>
      <p className="lead">Le lien est peut-être incomplet, ou la page a été déplacée.</p>
      <p>
        <Link className="btn btn-primary" href="/">
          Revenir à l&apos;accueil <span className="arrow">→</span>
        </Link>
      </p>
    </main>
  )
}
