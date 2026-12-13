import Link from 'next/link'
import styles from './Collaborations.module.css'

/** Appel à l'action commun aux pages de collaboration. */
export function CollabCta() {
  return (
    <section className={styles.cta} aria-labelledby="collab-cta-title">
      <div className="wrap">
        <span className="kick">Votre marque</span>
        <h2 id="collab-cta-title" data-reveal>
          Et si la prochaine collaboration <em>était la vôtre ?</em>
        </h2>
        <p className="lead" data-reveal>
          Décrivez votre produit en quelques clics : le brief arrive directement à Leena, par WhatsApp ou par email.
        </p>
        <Link className="btn btn-primary" href="/#brief">
          Envoyer un brief <span className="arrow">→</span>
        </Link>
      </div>
    </section>
  )
}
