'use client'

import { useEffect, useRef } from 'react'
import { formatCompact } from '@/lib/format'

/**
 * Compteur animé. La valeur finale est celle de la base, rendue par le
 * serveur dans le HTML (lisible sans JavaScript, par les robots et les
 * lecteurs d'écran) ; l'animation ne fait que partir de 0 pour y revenir.
 * Aucune copie indépendante des chiffres (cahier §7.5).
 */
export function Counter({ value, className, delay = 0 }: { value: number; className?: string; delay?: number }) {
  const ref = useRef<HTMLSpanElement>(null)
  const finalText = formatCompact(value)

  useEffect(() => {
    const el = ref.current
    if (!el || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    let frame = 0
    let timer: ReturnType<typeof setTimeout> | undefined
    const run = () => {
      const start = performance.now()
      const duration = 1800
      const tick = (now: number) => {
        const t = Math.min(1, (now - start) / duration)
        const eased = 1 - Math.pow(1 - t, 3)
        el.textContent = formatCompact(Math.round(value * eased))
        if (t < 1) frame = requestAnimationFrame(tick)
      }
      frame = requestAnimationFrame(tick)
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          observer.disconnect()
          timer = setTimeout(run, delay)
        }
      },
      { threshold: 0.4 },
    )
    observer.observe(el)
    return () => {
      observer.disconnect()
      cancelAnimationFrame(frame)
      if (timer) clearTimeout(timer)
      el.textContent = finalText
    }
  }, [value, delay, finalText])

  return (
    <b className={className}>
      {/* Partie animée masquée aux lecteurs d'écran, qui lisent directement la valeur finale. */}
      <span ref={ref} aria-hidden="true">
        {finalText}
      </span>
      <span className="visually-hidden">{finalText}</span>
    </b>
  )
}
