'use client'

import { useId, useState, type ChangeEvent } from 'react'
import type { MediaKind } from '@/lib/storage/types'
import styles from './ImageUpload.module.css'

type ImageUploadProps = {
  name: string
  kind: MediaKind
  label: string
  initialUrl?: string | null
  hint?: string
  onChange?: (url: string | null) => void
}

export function ImageUpload({ name, kind, label, initialUrl = null, hint, onChange }: ImageUploadProps) {
  const inputId = useId()
  const [url, setUrl] = useState<string | null>(initialUrl)
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [meta, setMeta] = useState<string | null>(null)

  async function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    if (!file) return

    setError(null)
    setMeta(null)
    setUploading(true)

    try {
      const body = new FormData()
      body.set('kind', kind)
      body.set('file', file)

      const res = await fetch('/api/admin/upload', { method: 'POST', body })
      const payload = (await res.json().catch(() => ({}))) as {
        url?: string
        width?: number
        height?: number
        size?: number
        error?: string
      }

      if (!res.ok || !payload.url) {
        setError(payload.error ?? 'Impossible d’importer cette image.')
        return
      }

      setUrl(payload.url)
      if (payload.width && payload.height && payload.size) {
        const kb = Math.max(1, Math.round(payload.size / 1024))
        setMeta(`WebP ${payload.width} × ${payload.height} px (${kb} Ko)`)
      }
      onChange?.(payload.url)
    } catch {
      setError('Erreur réseau lors de l’envoi de l’image.')
    } finally {
      setUploading(false)
      event.target.value = ''
    }
  }

  async function handleRemove() {
    const previous = url
    setUrl(null)
    setMeta(null)
    setError(null)
    onChange?.(null)

    if (previous) {
      await fetch('/api/admin/upload', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: previous }),
      }).catch(() => undefined)
    }
  }

  return (
    <div className={styles.wrapper}>
      <label htmlFor={inputId} className={styles.label}>
        {label}
      </label>
      {hint ? <p className={styles.hint}>{hint}</p> : null}

      <input type="hidden" name={name} value={url ?? ''} />

      <div className={styles.box}>
        {url ? (
          <div className={styles.preview}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={url} alt={`Aperçu : ${label}`} />
          </div>
        ) : null}

        <div className={styles.controls}>
          <input
            id={inputId}
            type="file"
            accept=".jpg,.jpeg,.png,.webp,.avif,image/jpeg,image/png,image/webp,image/avif"
            className={styles.fileInput}
            onChange={handleFileChange}
            disabled={uploading}
          />

          <div className={styles.actions}>
            {uploading ? <p className={styles.status}>Optimisation et envoi en cours…</p> : null}
            {meta ? <p className={styles.status}>{meta}</p> : null}
            {url && !uploading ? (
              <button type="button" className={styles.removeBtn} onClick={handleRemove}>
                Retirer l’image
              </button>
            ) : null}
          </div>

          {error ? (
            <p className={styles.error} role="alert" aria-live="polite">
              {error}
            </p>
          ) : null}
        </div>
      </div>
    </div>
  )
}
