import { FAQ } from '@/content/home'
import styles from './Faq.module.css'

/** FAQ en <details> natifs : accessibles au clavier, sans JavaScript. */
export function Faq() {
  return (
    <section id="faq" className="band" aria-labelledby="faq-title">
      <div className={`wrap ${styles.faq}`}>
        <div>
          <span className="kick" data-reveal>
            Questions
          </span>
          <h2 id="faq-title" className={styles.title} data-reveal>
            Ce que les marques me demandent.
          </h2>
        </div>
        <div>
          {FAQ.map((item, i) => (
            <details key={item.q} className={styles.item} open={i === 0}>
              <summary>
                <h3>{item.q}</h3>
                <i aria-hidden="true" />
              </summary>
              <p>{item.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  )
}
