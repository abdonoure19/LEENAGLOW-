'use client'

import { usePathname } from 'next/navigation'
import { useEffect } from 'react'

/**
 * Animations de défilement (GSAP + ScrollTrigger), chargées à la demande.
 * Le contenu est entièrement visible sans JavaScript : les états initiaux
 * ne sont posés qu'ici, et tout est annulé (ctx.revert) au démontage.
 * Désactivé si l'utilisateur préfère réduire les animations.
 */
export function Motion() {
  // Relancé à chaque changement de page : le cadre public est partagé entre les routes.
  const pathname = usePathname()
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    let revert: (() => void) | undefined
    let cancelled = false

    ;(async () => {
      const [{ gsap }, { ScrollTrigger }] = await Promise.all([import('gsap'), import('gsap/ScrollTrigger')])
      // Attendre la fin du chargement/hydratation streaming avant que GSAP ne modifie `style`.
      if (document.readyState !== 'complete') {
        await new Promise<void>((resolve) => window.addEventListener('load', () => resolve(), { once: true }))
      }
      await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()))
      if (cancelled) return
      gsap.registerPlugin(ScrollTrigger)
      // Animations calées sur le temps réel : sur un appareil lent, l'intro ne traîne pas.
      gsap.ticker.lagSmoothing(0)

      const ctx = gsap.context(() => {
        // Introduction du hero (pas de loader : la page est lisible immédiatement).
        if (document.querySelector('[data-hero-word]')) {
          gsap
            .timeline({ defaults: { ease: 'power3.out' } })
            .from('[data-hero-word]', { yPercent: 40, opacity: 0, duration: 1, stagger: 0.12 })
            .from('[data-hero-intro]', { y: 24, opacity: 0, duration: 0.8, stagger: 0.08 }, '-=.7')
            .from('[data-hero-scene]', { scale: 0.94, opacity: 0, duration: 1.1, stagger: 0.08 }, 0.1)
            .from('[data-hero-pill]', { y: 20, opacity: 0, duration: 0.7, stagger: 0.1 }, 0.7)
        }

        // Apparitions au défilement.
        ScrollTrigger.batch('[data-reveal]', {
          start: 'top 88%',
          once: true,
          onEnter: (els) => gsap.from(els, { y: 34, opacity: 0, duration: 0.9, stagger: 0.08, ease: 'power3.out' }),
        })
        gsap.utils.toArray<HTMLElement>('[data-reveal-img]').forEach((el) => {
          gsap.from(el, {
            clipPath: 'inset(12% 8% 12% 8% round 32px)',
            duration: 1.2,
            ease: 'power3.out',
            scrollTrigger: { trigger: el, start: 'top 85%', once: true },
          })
        })

        // Ligne de la méthode.
        const line = document.querySelector('[data-method-line]')
        if (line) {
          gsap.fromTo(
            line,
            { scaleX: 0 },
            { scaleX: 1, ease: 'none', scrollTrigger: { trigger: '[data-method]', start: 'top 75%', end: 'bottom 60%', scrub: 0.6 } },
          )
        }
      })
      revert = () => ctx.revert()
    })()

    return () => {
      cancelled = true
      revert?.()
    }
  }, [pathname])

  return null
}
