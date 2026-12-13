'use client'

import { useState } from 'react'

/** Copie une valeur dans le presse-papiers et annonce le résultat. */
export function CopyButton({ value, label, className }: { value: string; label: string; className?: string }) {
  const [state, setState] = useState<'idle' | 'done' | 'error'>('idle')

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value)
      setState('done')
    } catch {
      setState('error')
    }
    setTimeout(() => setState('idle'), 2200)
  }

  return (
    <>
      <button type="button" className={className} onClick={copy} aria-label={`Copier ${label}`}>
        {state === 'done' ? 'Copié' : state === 'error' ? 'Échec' : 'Copier'}
      </button>
      <span className="visually-hidden" role="status">
        {state === 'done' ? `${label} copié.` : state === 'error' ? 'Copie impossible : sélectionnez le texte.' : ''}
      </span>
    </>
  )
}
