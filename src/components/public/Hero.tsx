import Link from 'next/link'
import type { PublicSettings, PublicStatistics } from '@/lib/db/queries/public'
import { Counter } from './Counter'
import { HeroStage } from './HeroStage'
import { MailIcon, PhoneIcon } from './icons'
import { Product } from './Product'
import styles from './Hero.module.css'

type Props = { stats: PublicStatistics | null; settings: PublicSettings | null }

export function Hero({ stats, settings }: Props) {
  return (
    <section id="accueil" className={styles.hero} aria-labelledby="hero-title">
      <div className={styles.inner}>
        <div className={styles.copy}>
          <p className={styles.eyebrow} data-hero-intro>
            {settings?.availabilityLabel ? <span className={styles.available}>{settings.availabilityLabel}</span> : null}
            <span>Créatrice UGC beauté · Algérie</span>
          </p>
          <h1 id="hero-title" className={styles.title}>
            <span className={styles.word} data-hero-word>
              Leena
            </span>
            <span className={`${styles.word} ${styles.word2}`} data-hero-word>
              Glow
            </span>
          </h1>
          {settings?.heroTagline ? (
            <p className={styles.sub} data-hero-intro>
              {settings.heroTagline}
            </p>
          ) : null}
          <p className="lead" data-hero-intro>
            Photos UGC, vidéos avec ou sans voix off et unboxing pour les marques <strong>skincare</strong> et{' '}
            <strong>maquillage</strong>, mais aussi cheveux et hygiène.
          </p>
          <div className={styles.cta} data-hero-intro>
            <Link className="btn btn-primary" href="/#brief">
              Envoyer un brief <span className="arrow">→</span>
            </Link>
            <Link className="btn btn-ghost" href="/#portfolio">
              Voir mes vidéos
            </Link>
          </div>
          {settings ? (
            <div className={styles.contact} data-hero-intro>
              <a href={`tel:+${settings.whatsappNumber}`}>
                <PhoneIcon size={18} />
                {settings.contactPhone}
              </a>
              <a href={`mailto:${settings.contactEmail}`}>
                <MailIcon size={18} />
                {settings.contactEmail}
              </a>
            </div>
          ) : null}
        </div>

        <HeroStage className={styles.stage}>
          <div className={`${styles.lay} ${styles.arch}`} data-depth="4" data-hero-scene />
          <div className={`${styles.lay} ${styles.sun}`} data-depth="8" data-hero-scene />
          <div className={`${styles.lay} ${styles.blob}`} data-depth="10" data-hero-scene />
          <div className={`${styles.lay} ${styles.lf1}`} data-depth="34">
            <div className={styles.float} style={{ animationDelay: '-2s' }}>
              <Product name="leaf" align="center" />
            </div>
          </div>
          <div className={`${styles.lay} ${styles.phone}`} data-depth="16" data-hero-scene aria-hidden="true">
            <div className={styles.float} style={{ animationDelay: '-4s', animationDuration: '9s' }}>
              <div className={styles.phoneBody}>
                <div className={styles.phoneScreen}>
                  <span className={styles.phoneBars} aria-hidden="true">
                    <i />
                    <i />
                    <i />
                  </span>
                  <Product name="serum" className={styles.phoneProduct} />
                  <span className={styles.phoneCaption}>Ma routine du soir</span>
                </div>
              </div>
            </div>
          </div>
          <div className={`${styles.lay} ${styles.pod}`} data-depth="6" data-hero-scene>
            <i />
            <i />
            <i />
          </div>
          <div className={`${styles.lay} ${styles.tube}`} data-depth="14">
            <div className={styles.float} style={{ animationDelay: '-3s' }}>
              <Product name="tube" />
            </div>
          </div>
          <div className={`${styles.lay} ${styles.pump}`} data-depth="12">
            <div className={styles.float} style={{ animationDelay: '-5s' }}>
              <Product name="pump" />
            </div>
          </div>
          <div className={`${styles.shadow} ${styles.sa}`} />
          <div className={`${styles.shadow} ${styles.sb}`} />
          <div className={`${styles.shadow} ${styles.sc}`} />
          <div className={`${styles.lay} ${styles.serum}`} data-depth="18">
            <div className={styles.float}>
              <Product name="serum" />
            </div>
          </div>
          <div className={`${styles.lay} ${styles.lip}`} data-depth="22">
            <div className={styles.float} style={{ animationDelay: '-1.5s' }}>
              <Product name="lip" />
            </div>
          </div>
          <div className={`${styles.lay} ${styles.jar}`} data-depth="26">
            <div className={styles.float} style={{ animationDelay: '-2.5s', animationDuration: '8s' }}>
              <Product name="jar" />
            </div>
          </div>
          <div className={`${styles.lay} ${styles.swatch}`} data-depth="30">
            <div className={styles.float} style={{ animationDuration: '9s' }}>
              <Product name="swatch" align="center" />
            </div>
          </div>
          <div className={`${styles.lay} ${styles.dp1}`} data-depth="44">
            <div className={styles.float}>
              <Product name="drop" align="center" />
            </div>
          </div>
          <div className={`${styles.lay} ${styles.dp2}`} data-depth="50">
            <div className={styles.float} style={{ animationDelay: '-2s' }}>
              <Product name="drop" align="center" />
            </div>
          </div>
          <div className={`${styles.lay} ${styles.dp3}`} data-depth="38">
            <div className={styles.float} style={{ animationDelay: '-4s' }}>
              <Product name="drop" align="center" />
            </div>
          </div>

          {stats ? (
            <>
              <p className={`${styles.pill} ${styles.pa}`} data-hero-pill>
                <Counter value={stats.instagramFollowers} delay={900} />
                abonnés Instagram
              </p>
              <p className={`${styles.pill} ${styles.pb}`} data-hero-pill>
                <Counter value={stats.tiktokFollowers} delay={1000} />
                abonnés TikTok
              </p>
              <p className={`${styles.pill} ${styles.pc}`} data-hero-pill>
                <Counter value={stats.mostViewedVideo} delay={1100} />
                vues, meilleure vidéo TikTok
              </p>
            </>
          ) : null}
        </HeroStage>
      </div>

      <Link className={styles.scrollCue} href="/#a-propos">
        <i aria-hidden="true" />
        Défiler
      </Link>
    </section>
  )
}
