import Link from 'next/link'
import { SERVICES, SERVICES_INTRO, SPECIALTIES, VOICE_CAPTIONS } from '@/content/home'
import { Product } from './Product'
import { VoiceCaption } from './VoiceCaption'
import styles from './Services.module.css'

/**
 * Les quatre services officiels (cahier §5.4), chacun avec une scène
 * différente reprise du prototype. Les visuels sont des illustrations.
 */
export function Services() {
  const { photo, voice, silent, unboxing } = SERVICES
  return (
    <section id="services" className="band" aria-labelledby="services-title">
      <div className="wrap">
        <div className={styles.head}>
          <div>
            <span className="kick" data-reveal>
              Services
            </span>
            <h2 id="services-title" data-reveal>
              Quatre façons de faire aimer votre produit.
            </h2>
          </div>
          <p className="lead" data-reveal>
            {SERVICES_INTRO}
          </p>
        </div>

        <article className={styles.svc}>
          <div className={`${styles.vis} ${styles.photo}`} data-reveal-img aria-hidden="true">
            <div className={styles.pol}>
              <div style={{ background: 'linear-gradient(#cfe0d0,#9CBF9F)' }}>
                <Product name="pump" align="center" />
              </div>
              <small>texture</small>
            </div>
            <div className={styles.pol}>
              <div style={{ background: 'linear-gradient(#f4e4dc,#e2bfb1)' }}>
                <Product name="lip" align="center" />
              </div>
              <small>teinte</small>
            </div>
            <div className={styles.pol}>
              <div style={{ background: 'linear-gradient(#f4ede2,#e9dcc6)' }}>
                <Product name="serum" align="center" />
              </div>
              <small>packshot</small>
            </div>
            <span className={styles.flash} />
          </div>
          <div>
            <span className={styles.num}>{photo.number}</span>
            <h3 data-reveal>{photo.title}</h3>
            <p data-reveal>{photo.text}</p>
            <ul className={styles.tags} data-reveal>
              {photo.tags.map((t) => (
                <li key={t}>{t}</li>
              ))}
            </ul>
          </div>
        </article>

        <article className={styles.svc}>
          <div className={`${styles.vis} ${styles.voice}`} data-reveal-img aria-hidden="true">
            <span className={styles.mic}>
              <i />
              Enregistrement
            </span>
            <div className={styles.phone}>
              <div className={styles.screen}>
                <Product name="serum" className={styles.voiceProduct} />
                <VoiceCaption lines={VOICE_CAPTIONS} className={styles.caption} />
              </div>
            </div>
            <div className={styles.wave}>
              {Array.from({ length: 14 }, (_, i) => (
                <i key={i} style={{ animationDelay: `${-(i * 0.13).toFixed(2)}s` }} />
              ))}
            </div>
          </div>
          <div>
            <span className={styles.num}>{voice.number}</span>
            <h3 data-reveal>{voice.title}</h3>
            <p data-reveal>{voice.text}</p>
            <ul className={styles.tags} data-reveal>
              {voice.tags.map((t) => (
                <li key={t}>{t}</li>
              ))}
            </ul>
          </div>
        </article>

        <article className={styles.svc}>
          <div className={`${styles.vis} ${styles.silent}`} data-reveal-img aria-hidden="true">
            <div className={styles.notes}>
              <span>Texte à l’écran</span>
              <span>Musique</span>
              <span>Son ASMR</span>
            </div>
            <div className={styles.phone}>
              <div className={styles.screen}>
                <p className={styles.ost}>
                  La texture <em>fondante</em> en 2 secondes
                </p>
                <Product name="jar" className={styles.silentProduct} />
                <Product name="swatch" align="none" className={styles.swipe} />
              </div>
            </div>
          </div>
          <div>
            <span className={styles.num}>{silent.number}</span>
            <h3 data-reveal>{silent.title}</h3>
            <p data-reveal>{silent.text}</p>
            <ul className={styles.tags} data-reveal>
              {silent.tags.map((t) => (
                <li key={t}>{t}</li>
              ))}
            </ul>
          </div>
        </article>

        <article className={`${styles.svc} ${styles.last}`}>
          <div className={`${styles.vis} ${styles.teaser}`} data-reveal-img>
            <div>
              <p>
                Le quatrième service
                <br />a sa propre scène.
              </p>
              <Link className={`btn btn-ghost ${styles.teaserBtn}`} href="/#unboxing">
                Découvrir l’unboxing <span aria-hidden="true">↓</span>
              </Link>
            </div>
          </div>
          <div>
            <span className={styles.num}>{unboxing.number}</span>
            <h3 data-reveal>{unboxing.title}</h3>
            <p data-reveal>{unboxing.text}</p>
          </div>
        </article>

        <ul className={styles.spec} aria-label="Spécialités" data-reveal>
          {SPECIALTIES.map((s) => (
            <li key={s.name}>
              <b>{s.name}</b>
              <small>{s.detail}</small>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
