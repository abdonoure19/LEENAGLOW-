'use client'

import { useEffect, useState } from 'react'

/** Sous-titre « tapé » du téléphone de démonstration (illustration, pas une vraie vidéo). */
export function VoiceCaption({ lines, className }: { lines: readonly string[]; className?: string }) {
  const [text, setText] = useState(lines[0] ?? '')

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || lines.length === 0) return
    let line = 0
    let char = 0
    let timer: ReturnType<typeof setTimeout>
    const type = () => {
      const current = lines[line] ?? ''
      setText(current.slice(0, char))
      if (char < current.length) {
        char++
        timer = setTimeout(type, 55)
      } else {
        timer = setTimeout(() => {
          char = 0
          line = (line + 1) % lines.length
          type()
        }, 1800)
      }
    }
    timer = setTimeout(type, 400)
    return () => clearTimeout(timer)
  }, [lines])

  return (
    <div className={className} aria-hidden="true">
      {text}
    </div>
  )
}
