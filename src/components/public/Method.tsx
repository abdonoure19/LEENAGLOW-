import { METHOD_STEPS } from '@/content/home'
import styles from './Method.module.css'

export function Method() {
  return (
    <section id="methode" className="band" aria-labelledby="method-title">
      <div className="wrap">
        <span className="kick" data-reveal>
          Méthode
        </span>
        <h2 id="method-title" className={styles.title} data-reveal>
          Du brief à la livraison, sans friction.
        </h2>
        <div className={styles.track} data-method>
          <span className={styles.line} data-method-line aria-hidden="true" />
          <ol className={styles.steps}>
          {METHOD_STEPS.map((s, i) => (
            <li key={s.title} className={styles.step} data-reveal>
              <i aria-hidden="true">{i + 1}</i>
              <h3>{s.title}</h3>
              <p>{s.text}</p>
            </li>
          ))}
          </ol>
        </div>
      </div>
    </section>
  )
}
