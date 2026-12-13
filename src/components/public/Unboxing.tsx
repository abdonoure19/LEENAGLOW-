'use client'

import { useEffect, useRef, useState } from 'react'
import { UNBOXING_STEPS } from '@/content/home'
import { Product } from './Product'
import styles from './Unboxing.module.css'

/**
 * Scène signature de l'unboxing (cahier §3.5), reprise du prototype :
 * la boîte s'ouvre au fil du défilement et les étapes s'allument.
 * Sans JavaScript ou avec « mouvement réduit », la scène est affichée ouverte.
 */
export function Unboxing() {
  const sectionRef = useRef<HTMLElement>(null)
  const [step, setStep] = useState(UNBOXING_STEPS.length - 1)

  useEffect(() => {
    const section = sectionRef.current
    if (!section || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    let revert: (() => void) | undefined
    let cancelled = false

    ;(async () => {
      const [{ gsap }, { ScrollTrigger }] = await Promise.all([import('gsap'), import('gsap/ScrollTrigger')])
      if (cancelled) return
      gsap.registerPlugin(ScrollTrigger)
      // Animations calées sur le temps réel : sur un appareil lent, l'intro ne traîne pas.
      gsap.ticker.lagSmoothing(0)
      const ctx = gsap.context(() => {
        setStep(0)
        const q = gsap.utils.selector(section)
        gsap.set(q('[data-rise]'), { x: 0, y: 0, xPercent: 0, yPercent: 38, rotate: 0, opacity: 0 })
        gsap.set(q('[data-lid]'), { x: 0, y: 0, rotate: 0, opacity: 1 })
        const tl = gsap.timeline({ defaults: { ease: 'power2.inOut' } })
        tl.to(q('[data-lid]'), { y: -150, x: 60, rotate: 16, transformOrigin: '50% 100%', duration: 1 })
          .to(q('[data-tissue]'), { y: -8, duration: 0.4 }, '<.5')
          .to(q('[data-rise="4"]'), { yPercent: -20, opacity: 1, duration: 1 }, '>-.2')
          .to(q('[data-rise="2"]'), { yPercent: -30, xPercent: -30, rotate: -8, opacity: 1, duration: 1 }, '<.15')
          .to(q('[data-rise="3"]'), { yPercent: -34, xPercent: 30, rotate: 9, opacity: 1, duration: 1 }, '<.15')
          .to(q('[data-rise="1"]'), { yPercent: -46, opacity: 1, duration: 1.2 }, '<.15')
          .to(q('[data-lid]'), { opacity: 0, duration: 0.4 }, '>-.4')
        const onUpdate = (self: ScrollTrigger) => setStep(Math.min(UNBOXING_STEPS.length - 1, Math.floor(self.progress * UNBOXING_STEPS.length)))
        const mm = gsap.matchMedia()
        mm.add('(min-width: 901px)', () => {
          ScrollTrigger.create({ trigger: section, start: 'top top', end: '+=1600', pin: q('[data-pin]')[0], scrub: 0.6, animation: tl, onUpdate })
        })
        mm.add('(max-width: 900px)', () => {
          ScrollTrigger.create({ trigger: q('[data-box]')[0], start: 'top 85%', end: 'bottom 35%', scrub: 0.6, animation: tl, onUpdate })
        })
      }, section)
      revert = () => ctx.revert()
    })()

    return () => {
      cancelled = true
      revert?.()
      setStep(UNBOXING_STEPS.length - 1)
    }
  }, [])

  return (
    <section id="unboxing" ref={sectionRef} className={styles.section} aria-labelledby="unboxing-title">
      <div className={styles.inner} data-pin>
        <div>
          <span className="kick">Service signature</span>
          <h2 id="unboxing-title">
            L’unboxing,
            <br />
            <em>comme une première fois.</em>
          </h2>
          <p className="lead">
            Vos clientes achètent avec les yeux avant d’acheter avec la peau. Je filme le moment où le colis s’ouvre : le
            packaging, la découverte, puis le premier essai.
          </p>
          <ol className={styles.steps}>
            {UNBOXING_STEPS.map((s, i) => (
              <li key={s.title} className={i <= step ? styles.on : undefined}>
                <b aria-hidden="true">{i + 1}</b>
                <div>
                  <strong>{s.title}</strong>
                  <span>{s.text}</span>
                </div>
              </li>
            ))}
          </ol>
          <p className={styles.note}>Format Reel et TikTok · avec ou sans voix off</p>
        </div>

        <div className={styles.box} data-box aria-hidden="true">
          <div className={styles.glow} />
          <div className={`${styles.rise} ${styles.r4}`} data-rise="4">
            <Product name="jar" />
          </div>
          <div className={`${styles.rise} ${styles.r2}`} data-rise="2">
            <Product name="pump" />
          </div>
          <div className={`${styles.rise} ${styles.r3}`} data-rise="3">
            <Product name="lip" />
          </div>
          <div className={`${styles.rise} ${styles.r1}`} data-rise="1">
            <Product name="serum" />
          </div>
          <svg viewBox="0 0 400 400" className={styles.boxSvg}>
            <defs>
              <linearGradient id="ub-kraft" x1="0" x2="1">
                <stop offset="0" stopColor="#c9b28b" />
                <stop offset=".5" stopColor="#e9dcc6" />
                <stop offset="1" stopColor="#bda47a" />
              </linearGradient>
            </defs>
            <ellipse cx="200" cy="356" rx="160" ry="20" fill="#000" opacity=".28" />
            <g data-tissue>
              <path d="M78 240 L120 196 L150 232 L190 186 L222 230 L262 190 L292 232 L322 200 L330 244z" fill="#9CBF9F" />
              <path d="M90 242 L132 210 L170 240 L210 204 L250 240 L292 210 L318 246z" fill="#b9d6bb" />
            </g>
            <path d="M70 236 H330 V344 Q330 352 322 352 H78 Q70 352 70 344z" fill="url(#ub-kraft)" />
            <rect x="70" y="236" width="260" height="8" fill="#000" opacity=".1" />
            <rect x="186" y="236" width="28" height="116" fill="#24402F" opacity=".9" />
            <g data-lid className={styles.lid}>
              <path d="M58 206 H342 V238 Q342 246 334 246 H66 Q58 246 58 238z" fill="url(#ub-kraft)" />
              <path d="M58 206 L84 186 H316 L342 206z" fill="#e9dcc6" />
              <rect x="186" y="186" width="28" height="60" fill="#24402F" />
              <path d="M200 186c-30-34-62-30-58-10 3 14 32 12 58 10zM200 186c30-34 62-30 58-10-3 14-32 12-58 10z" fill="#24402F" />
              <path d="M200 186c-22-24-44-22-42-12M200 186c22-24 44-22 42-12" stroke="#9CBF9F" strokeWidth="2" fill="none" />
              <circle cx="200" cy="186" r="9" fill="#9CBF9F" />
            </g>
          </svg>
        </div>
      </div>
    </section>
  )
}
