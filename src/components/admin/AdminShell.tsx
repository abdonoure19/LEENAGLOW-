'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useCallback, useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { LogoMark, LogoWordmark } from '@/components/ui/Logo'
import styles from './AdminShell.module.css'

type NavItem =
  | { kind: 'link'; label: string; href: string; external?: boolean }
  | { kind: 'soon'; label: string }

const ADMIN_NAV: NavItem[] = [
  { kind: 'link', label: 'Vue d’ensemble', href: '/admin' },
  { kind: 'link', label: 'Statistiques', href: '/admin/statistiques' },
  { kind: 'link', label: 'Marques partenaires', href: '/admin/marques' },
  { kind: 'link', label: 'Collaborations / Contenus', href: '/admin/portfolio' },
  { kind: 'link', label: 'Paramètres', href: '/admin/parametres' },
  { kind: 'link', label: 'Aperçu du site', href: '/', external: true },
]

type AdminShellProps = {
  adminEmail: string
  logoutSlot: ReactNode
  children: ReactNode
}

/**
 * Cadre commun du dashboard d'administration (cahier §7.3).
 * Barre latérale sur desktop, tiroir accessible au clavier sur mobile.
 */
export function AdminShell({ adminEmail, logoutSlot, children }: AdminShellProps) {
  const pathname = usePathname()
  const [open, setOpen] = useState(false)
  const navId = useId()
  const menuBtnRef = useRef<HTMLButtonElement>(null)
  const closeBtnRef = useRef<HTMLButtonElement>(null)

  const close = useCallback((restoreFocus = true) => {
    setOpen(false)
    if (restoreFocus) menuBtnRef.current?.focus()
  }, [])

  useEffect(() => {
    if (!open) return
    closeBtnRef.current?.focus()
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close(true)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, close])

  return (
    <div className={styles.shell}>
      <div
        className={styles.backdrop}
        data-open={open ? 'true' : 'false'}
        aria-hidden="true"
        onClick={() => close(true)}
      />

      <aside
        id={navId}
        className={styles.sidebar}
        data-open={open ? 'true' : 'false'}
        aria-label="Navigation de l’administration"
      >
        <div className={styles.brandRow}>
          <Link href="/admin" className={styles.brandLink} onClick={() => close(false)}>
            <LogoMark size={34} />
            <LogoWordmark />
          </Link>
          <span className={styles.adminBadge}>Admin</span>
          {open ? (
            <button
              ref={closeBtnRef}
              type="button"
              className={styles.menuBtn}
              onClick={() => close(true)}
              aria-label="Fermer le menu"
            >
              ✕
            </button>
          ) : null}
        </div>

        <nav className={styles.nav}>
          <ul className={styles.navList}>
            {ADMIN_NAV.map((item) => {
              if (item.kind === 'soon') {
                return (
                  <li key={item.label}>
                    <span className={styles.navSoon} aria-disabled="true">
                      <span>{item.label}</span>
                      <span className={styles.soonTag}>Phase 5</span>
                    </span>
                  </li>
                )
              }

              const isActive = !item.external && pathname === item.href
              return (
                <li key={item.label}>
                  {item.external ? (
                    <a
                      href={item.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={styles.navLink}
                      onClick={() => close(false)}
                    >
                      <span>{item.label}</span>
                      <span aria-hidden="true">↗</span>
                    </a>
                  ) : (
                    <Link
                      href={item.href}
                      className={styles.navLink}
                      aria-current={isActive ? 'page' : undefined}
                      onClick={() => close(false)}
                    >
                      <span>{item.label}</span>
                    </Link>
                  )}
                </li>
              )
            })}
          </ul>
        </nav>

        <div className={styles.sidebarFooter}>
          <p className={styles.userEmail} title={adminEmail}>
            {adminEmail}
          </p>
          {logoutSlot}
        </div>
      </aside>

      <div className={styles.mainWrap}>
        <header className={styles.mobileBar}>
          <Link href="/admin" className={styles.brandLink}>
            <LogoMark size={30} />
            <LogoWordmark />
          </Link>
          <button
            ref={menuBtnRef}
            type="button"
            className={styles.menuBtn}
            aria-expanded={open}
            aria-controls={navId}
            onClick={() => setOpen((v) => !v)}
          >
            Menu
          </button>
        </header>

        <main id="contenu" tabIndex={-1} className={styles.main}>
          {children}
        </main>
      </div>
    </div>
  )
}
