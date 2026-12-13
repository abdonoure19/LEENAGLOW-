/**
 * Monogramme LeenaGlow.
 * ⚠️ Reconstitution provisoire reprise du prototype : le fichier SVG officiel
 * (cahier §3.4) n'a pas encore été fourni. Remplacer uniquement ce composant
 * lorsqu'il sera disponible.
 */
type LogoMarkProps = { size?: number; className?: string }

export function LogoMark({ size = 42, className }: LogoMarkProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true" focusable="false" className={className}>
      <circle cx="32" cy="32" r="31" fill="#24402F" />
      <path d="M24 16v28h17" fill="none" stroke="#F4EDE2" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M33 34c0-10 7-16 15-17-1 9-6 16-15 17z" fill="#9CBF9F" />
      <path d="M47 39l1.6 4 4 1.6-4 1.6-1.6 4-1.6-4-4-1.6 4-1.6z" fill="#E9DCC6" />
    </svg>
  )
}

/** Mot-symbole « Leena*Glow* » : Glow en italique vert (cahier §3.4). */
export function LogoWordmark({ className }: { className?: string }) {
  return (
    <span className={className}>
      Leena<i style={{ color: 'var(--brand)' }}>Glow</i>
    </span>
  )
}
