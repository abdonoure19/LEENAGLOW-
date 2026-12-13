'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useCallback, useEffect, useRef, useState } from 'react'
import { LogoMark } from '@/components/ui/Logo'
import { NAV_LINKS } from './nav-links'
import styles from './SiteHeader.module.css'

export function SiteHeader() {
  const pathname = usePathname()
  const isHome = pathname === '/'
  // Hors accueil, l'entrée active dépend de la route (ex. /collaborations/…).
  const routeSection = pathname.startsWith('/collaborations') ? 'collaborations' : ''
  const [open, setOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const solid = !isHome || scrolled
  const [active, setActive] = useState<string>('')
  const buttonRef = useRef<HTMLButtonElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)

  const close = useCallback((restoreFocus = true) => {
    setOpen(false)
    if (restoreFocus) buttonRef.current?.focus()
  }, [])

  // Fond plein après défilement (toujours plein hors de l'accueil).
  useEffect(() => {
    if (!isHome) return
    const onScroll = () => setScrolled(window.scrollY > 30)
    const first = requestAnimationFrame(onScroll)
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      cancelAnimationFrame(first)
      window.removeEventListener('scroll', onScroll)
    }
  }, [isHome])

  // Section active, via IntersectionObserver (aucun calcul à chaque défilement).
  useEffect(() => {
    if (!isHome) return
    // Toutes les sections sont observées : une section hors menu (audience,
    // unboxing, brief) efface le surlignage au lieu de garder le précédent.
    const sections = Array.from(document.querySelectorAll<HTMLElement>('main section[id], footer[id]'))
    const observer = new IntersectionObserver(
      (entries) => {
        for (const e of entries) if (e.isIntersecting) setActive(e.target.id)
      },
      { rootMargin: '-45% 0px -50% 0px' },
    )
    sections.forEach((s) => observer.observe(s))
    return () => observer.disconnect()
  }, [isHome])

  // Menu mobile : verrouille le défilement, rend le reste de la page inerte, Échap ferme.
  useEffect(() => {
    if (!open) return
    const outside = Array.from(document.querySelectorAll<HTMLElement>('body > *:not(header), main, footer')).filter(
      (el) => !el.contains(buttonRef.current),
    )
    outside.forEach((el) => el.setAttribute('inert', ''))
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    panelRef.current?.querySelector<HTMLAnchorElement>('a')?.focus()
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close()
    }
    window.addEventListener('keydown', onKey)
    return () => {
      outside.forEach((el) => el.removeAttribute('inert'))
      document.body.style.overflow = previousOverflow
      window.removeEventListener('keydown', onKey)
    }
  }, [open, close])

  // Ferme le menu si l'écran repasse en largeur desktop.
  useEffect(() => {
    const mq = window.matchMedia('(min-width: 1181px)')
    const onChange = () => mq.matches && setOpen(false)
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])

  return (
    <header className={`${styles.header} ${solid || open ? styles.solid : ''} ${open ? styles.isOpen : ''}`}>
      <nav className={styles.nav} aria-label="Navigation principale">
        <Link className={styles.logo} href="/" aria-label="LeenaGlow, accueil">
          <LogoMark size={42} />
          <b>
            Leena<i>Glow</i>
          </b>
        </Link>

        <div id="menu-principal" ref={panelRef} className={`${styles.links} ${open ? styles.open : ''}`}>
          {NAV_LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={(isHome ? active : routeSection) === link.section ? styles.on : undefined}
              aria-current={isHome ? (active === link.section ? 'location' : undefined) : routeSection === link.section ? 'page' : undefined}
              onClick={() => close(false)}
            >
              {link.label}
            </Link>
          ))}
          <Link className={`btn btn-primary ${styles.mobileCta}`} href="/#brief" onClick={() => close(false)}>
            Collaborer <span className="arrow">→</span>
          </Link>
        </div>

        <Link className={`btn btn-primary ${styles.cta}`} href="/#brief">
          Collaborer <span className="arrow">→</span>
        </Link>

        <button
          ref={buttonRef}
          type="button"
          className={styles.menuButton}
          aria-expanded={open}
          aria-controls="menu-principal"
          onClick={() => setOpen((v) => !v)}
        >
          <span className="visually-hidden">{open ? 'Fermer le menu' : 'Ouvrir le menu'}</span>
          <span aria-hidden="true" />
          <span aria-hidden="true" />
        </button>
      </nav>
    </header>
  )
}
