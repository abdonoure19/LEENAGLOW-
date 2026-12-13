import { ABOUT } from '@/content/home'
import { LogoMark } from '@/components/ui/Logo'
import styles from './About.module.css'

/**
 * Présentation de Leena (absente du prototype, demandée par le cahier §4.1).
 * Aucune photo n'a été fournie : composition typographique, sans image
 * générée ni portrait de substitution.
 */
export function About() {
  return (
    <section id="a-propos" className={`band ${styles.about}`} aria-labelledby="about-title">
      <div className={`wrap ${styles.grid}`}>
        <div className={styles.text}>
          <span className="kick" data-reveal>
            {ABOUT.kicker}
          </span>
          <h2 id="about-title" data-reveal>
            {ABOUT.title}
          </h2>
          {ABOUT.body.map((p) => (
            <p key={p.slice(0, 20)} className="lead" data-reveal>
              {p}
            </p>
          ))}
        </div>
        <figure className={styles.motto} data-reveal>
          <LogoMark size={64} className={styles.mark} />
          <blockquote>
            <p lang="en">« {ABOUT.motto} »</p>
          </blockquote>
          <figcaption>La règle de LeenaGlow</figcaption>
        </figure>
      </div>
      <ul className={`wrap ${styles.pillars}`}>
        {ABOUT.pillars.map((p) => (
          <li key={p.title} data-reveal>
            <h3>{p.title}</h3>
            <p>{p.text}</p>
          </li>
        ))}
      </ul>
    </section>
  )
}
