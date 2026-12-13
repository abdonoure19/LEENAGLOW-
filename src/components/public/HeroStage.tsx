'use client'

import { useEffect, useRef } from 'react'

/** Parallaxe discrète à la souris (desktop uniquement, désactivée si mouvement réduit). */
/** Les calques décoratifs sont des SVG aria-hidden ; seules les pastilles de chiffres sont lues. */
export function HeroStage({ className, children }: { className?: string; children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const stage = ref.current
    if (!stage) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    if (!window.matchMedia('(pointer: fine)').matches) return
    const layers = Array.from(stage.querySelectorAll<HTMLElement>('[data-depth]'))
    let mx = 0
    let my = 0
    let cx = 0
    let cy = 0
    let frame = 0
    const onMove = (e: PointerEvent) => {
      mx = e.clientX / window.innerWidth - 0.5
      my = e.clientY / window.innerHeight - 0.5
    }
    const loop = () => {
      cx += (mx - cx) * 0.06
      cy += (my - cy) * 0.06
      for (const l of layers) {
        const d = Number(l.dataset.depth)
        l.style.translate = `${(-cx * d).toFixed(2)}px ${(-cy * d).toFixed(2)}px`
      }
      frame = requestAnimationFrame(loop)
    }
    window.addEventListener('pointermove', onMove, { passive: true })
    frame = requestAnimationFrame(loop)
    return () => {
      window.removeEventListener('pointermove', onMove)
      cancelAnimationFrame(frame)
    }
  }, [])

  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  )
}
