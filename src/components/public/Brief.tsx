'use client'

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import {
  BRIEF_CATEGORIES,
  BRIEF_CONTENT_TYPES,
  BRIEF_PLATFORMS,
  BRIEF_QUANTITY_MAX,
  BRIEF_QUANTITY_MIN,
  buildBriefMessage,
  buildMailtoUrl,
  buildWhatsAppUrl,
  clampQuantity,
  todayInAlgiers,
  validateBrief,
  type BriefErrors,
  type BriefInput,
} from '@/lib/brief'
import type { PublicSettings } from '@/lib/db/queries/public'
import styles from './Brief.module.css'

const DRAFT_KEY = 'lg-brief'

const TYPE_ICONS: Record<(typeof BRIEF_CONTENT_TYPES)[number], React.ReactNode> = {
  'Photos UGC': (
    <>
      <rect x="4" y="7" width="22" height="16" rx="3" />
      <circle cx="15" cy="15" r="4.5" />
      <path d="M10 7l2-3h6l2 3" />
    </>
  ),
  'Vidéo avec voix off': (
    <>
      <rect x="11" y="3" width="8" height="14" rx="4" />
      <path d="M7 14a8 8 0 0016 0M15 22v4" />
    </>
  ),
  'Vidéo sans voix off': (
    <>
      <rect x="8" y="3" width="14" height="24" rx="3" />
      <path d="M13 11l6 4-6 4z" />
    </>
  ),
  Unboxing: (
    <>
      <path d="M4 11l11-6 11 6-11 6z" />
      <path d="M4 11v10l11 6 11-6V11M15 17v10" />
    </>
  ),
}

const noopSubscribe = () => () => {}

const FIELD_ORDER: (keyof BriefInput)[] = ['brand', 'contactName', 'contentTypes', 'quantity', 'category', 'platform', 'deliveryDate', 'note']

/** Générateur de brief (cahier §5.8) : rien n'est envoyé à un serveur. */
export function Brief({ settings }: { settings: PublicSettings }) {
  const [input, setInput] = useState<BriefInput>({
    brand: '',
    contactName: '',
    contentTypes: ['Vidéo avec voix off'],
    quantity: 2,
    category: 'Skincare',
    platform: 'Instagram',
    deliveryDate: '',
    note: '',
  })
  const [showErrors, setShowErrors] = useState(false)
  const [status, setStatus] = useState('')
  // Date du jour lue côté navigateur uniquement ('' au rendu serveur) : évite un écart d'hydratation.
  const today = useSyncExternalStore(noopSubscribe, todayInAlgiers, () => '')
  const formRef = useRef<HTMLFormElement>(null)

  // Restaure un brouillon (marque, nom, message) : simple confort, jamais indispensable.
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(DRAFT_KEY) ?? '{}') as Partial<Record<'b' | 'n' | 'note', string>>
      if (saved.b || saved.n || saved.note) {
        // Lecture d'un stockage externe après hydratation : cas légitime de setState dans un effet.
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setInput((v) => ({ ...v, brand: saved.b ?? '', contactName: saved.n ?? '', note: saved.note ?? '' }))
      }
    } catch {
      /* stockage indisponible : on continue sans brouillon */
    }
  }, [])

  useEffect(() => {
    try {
      localStorage.setItem(DRAFT_KEY, JSON.stringify({ b: input.brand, n: input.contactName, note: input.note }))
    } catch {
      /* ignoré */
    }
  }, [input.brand, input.contactName, input.note])

  const errors: BriefErrors = useMemo(() => (today ? validateBrief(input, today) : {}), [input, today])
  const message = buildBriefMessage(input)
  const visibleErrors = showErrors ? errors : {}
  const update = <K extends keyof BriefInput>(key: K, value: BriefInput[K]) => {
    setInput((v) => ({ ...v, [key]: value }))
    setStatus('')
  }

  /** Vérifie avant envoi ; en cas d'erreur, bloque et place le focus sur le premier champ fautif. */
  const guard = (e: React.MouseEvent, success: string) => {
    const current = validateBrief(input, today || todayInAlgiers())
    if (Object.keys(current).length > 0) {
      e.preventDefault()
      setShowErrors(true)
      const count = Object.keys(current).length
      setStatus(`Le brief est incomplet : ${count} point${count > 1 ? 's' : ''} à corriger.`)
      const first = FIELD_ORDER.find((k) => current[k])
      requestAnimationFrame(() => formRef.current?.querySelector<HTMLElement>(`[data-field="${first}"]`)?.focus())
      return false
    }
    setStatus(success)
    return true
  }

  const copy = async (e: React.MouseEvent) => {
    if (!guard(e, '')) return
    try {
      await navigator.clipboard.writeText(message)
      setStatus('Brief copié. Collez-le dans votre message.')
    } catch {
      setStatus('Copie impossible ici : sélectionnez le texte du brief pour le copier.')
    }
  }

  const fieldError = (key: keyof BriefInput) =>
    visibleErrors[key] ? (
      <p id={`brief-${key}-error`} className={styles.error}>
        {visibleErrors[key]}
      </p>
    ) : null
  const describedBy = (key: keyof BriefInput) => (visibleErrors[key] ? `brief-${key}-error` : undefined)

  return (
    <section id="brief" className={`band ${styles.section}`} aria-labelledby="brief-title">
      <div className="wrap">
        <span className="kick" data-reveal>
          Brief
        </span>
        <h2 id="brief-title" className={styles.title} data-reveal>
          Votre brief s’écrit pendant que vous cliquez.
        </h2>
        <p className="lead" data-reveal>
          Remplissez ces quelques champs : un message récapitulatif se prépare à droite, prêt à m’être envoyé par WhatsApp
          ou par email. Rien n’est enregistré sur ce site.
        </p>

        <div className={styles.layout}>
          <form ref={formRef} className={styles.form} noValidate onSubmit={(e) => e.preventDefault()} aria-describedby="brief-required">
            <p id="brief-required" className={styles.required}>
              Les champs marqués <span aria-hidden="true">*</span>
              <span className="visually-hidden">d’un astérisque</span> sont obligatoires.
            </p>

            <fieldset className={styles.fs}>
              <legend>
                Vous <em>étape 1</em>
              </legend>
              <div className={styles.row}>
                <div className={styles.field}>
                  <input
                    id="brief-brand"
                    data-field="brand"
                    autoComplete="organization"
                    placeholder=" "
                    value={input.brand}
                    maxLength={80}
                    required
                    aria-invalid={!!visibleErrors.brand}
                    aria-describedby={describedBy('brand')}
                    onChange={(e) => update('brand', e.target.value)}
                  />
                  <label htmlFor="brief-brand">
                    Nom de la marque <span aria-hidden="true">*</span>
                  </label>
                  {fieldError('brand')}
                </div>
                <div className={styles.field}>
                  <input
                    id="brief-name"
                    data-field="contactName"
                    autoComplete="name"
                    placeholder=" "
                    value={input.contactName}
                    maxLength={80}
                    aria-invalid={!!visibleErrors.contactName}
                    aria-describedby={describedBy('contactName')}
                    onChange={(e) => update('contactName', e.target.value)}
                  />
                  <label htmlFor="brief-name">Votre nom</label>
                  {fieldError('contactName')}
                </div>
              </div>
            </fieldset>

            <fieldset className={styles.fs} aria-describedby={describedBy('contentTypes')}>
              <legend>
                Contenus <span aria-hidden="true">*</span> <em>étape 2</em>
              </legend>
              <div className={styles.tiles}>
                {BRIEF_CONTENT_TYPES.map((type, i) => (
                  <label key={type} className={styles.tile}>
                    <input
                      type="checkbox"
                      value={type}
                      data-field={i === 0 ? 'contentTypes' : undefined}
                      checked={input.contentTypes.includes(type)}
                      onChange={(e) =>
                        update(
                          'contentTypes',
                          e.target.checked
                            ? BRIEF_CONTENT_TYPES.filter((t) => t === type || input.contentTypes.includes(t))
                            : input.contentTypes.filter((t) => t !== type),
                        )
                      }
                    />
                    <span>
                      <svg viewBox="0 0 30 30" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" aria-hidden="true">
                        {TYPE_ICONS[type]}
                      </svg>
                      <b>{type}</b>
                    </span>
                  </label>
                ))}
              </div>
              {fieldError('contentTypes')}
            </fieldset>

            <fieldset className={styles.fs}>
              <legend>
                Détails <em>étape 3</em>
              </legend>
              <div className={styles.row}>
                <div className={styles.qty} role="group" aria-labelledby="brief-qty-label">
                  <span id="brief-qty-label" className="visually-hidden">
                    Quantité de contenus
                  </span>
                  <button
                    type="button"
                    onClick={() => update('quantity', clampQuantity(input.quantity - 1))}
                    disabled={input.quantity <= BRIEF_QUANTITY_MIN}
                    aria-label="Un contenu de moins"
                  >
                    −
                  </button>
                  <output aria-live="polite" data-field="quantity">
                    {input.quantity}
                    <small>contenu{input.quantity > 1 ? 's' : ''}</small>
                  </output>
                  <button
                    type="button"
                    onClick={() => update('quantity', clampQuantity(input.quantity + 1))}
                    disabled={input.quantity >= BRIEF_QUANTITY_MAX}
                    aria-label="Un contenu de plus"
                  >
                    +
                  </button>
                </div>
                <div className={styles.field}>
                  <select id="brief-cat" data-field="category" value={input.category} onChange={(e) => update('category', e.target.value)}>
                    {BRIEF_CATEGORIES.map((c) => (
                      <option key={c}>{c}</option>
                    ))}
                  </select>
                  <label htmlFor="brief-cat">Catégorie du produit</label>
                </div>
              </div>
              <div className={styles.row}>
                <div className={styles.field}>
                  <select id="brief-plat" data-field="platform" value={input.platform} onChange={(e) => update('platform', e.target.value)}>
                    {BRIEF_PLATFORMS.map((p) => (
                      <option key={p}>{p}</option>
                    ))}
                  </select>
                  <label htmlFor="brief-plat">Plateforme principale</label>
                </div>
                <div className={styles.field}>
                  <input
                    id="brief-date"
                    data-field="deliveryDate"
                    type="date"
                    min={today || undefined}
                    value={input.deliveryDate}
                    aria-invalid={!!visibleErrors.deliveryDate}
                    aria-describedby={describedBy('deliveryDate')}
                    onChange={(e) => update('deliveryDate', e.target.value)}
                  />
                  <label htmlFor="brief-date">Date de livraison souhaitée</label>
                  {fieldError('deliveryDate')}
                </div>
              </div>
              <div className={styles.field}>
                <textarea
                  id="brief-note"
                  data-field="note"
                  placeholder=" "
                  maxLength={1000}
                  value={input.note}
                  aria-invalid={!!visibleErrors.note}
                  aria-describedby={describedBy('note')}
                  onChange={(e) => update('note', e.target.value)}
                />
                <label htmlFor="brief-note">Votre message : produit, message clé, ton</label>
                {fieldError('note')}
              </div>
            </fieldset>
          </form>

          <aside className={styles.letter} aria-labelledby="brief-preview-title">
            <h3 id="brief-preview-title" className="visually-hidden">
              Aperçu du message
            </h3>
            <div className={styles.to}>
              <span className={styles.toMark} aria-hidden="true">
                L
              </span>
              <div>
                <b>À : Leena</b>
                <br />
                <span>
                  {settings.contactPhone} · {settings.contactEmail}
                </span>
              </div>
            </div>
            <pre className={styles.preview}>{message}</pre>
            <a
              className={`btn ${styles.wa}`}
              href={buildWhatsAppUrl(settings.whatsappNumber, message)}
              target="_blank"
              rel="noopener noreferrer"
              onClick={(e) => guard(e, 'WhatsApp s’ouvre avec votre brief : il ne reste qu’à appuyer sur Envoyer.')}
            >
              Envoyer sur WhatsApp <span className="arrow">→</span>
              <span className="visually-hidden"> (nouvel onglet)</span>
            </a>
            <a
              className={`btn btn-ghost ${styles.ghost}`}
              href={buildMailtoUrl(settings.contactEmail, input.brand, message)}
              onClick={(e) => guard(e, 'Votre messagerie s’ouvre avec le brief prérempli.')}
            >
              Envoyer par email
            </a>
            <button type="button" className={`btn btn-ghost ${styles.ghost}`} onClick={copy}>
              Copier le brief
            </button>
            <p className={styles.status} role="status">
              {status}
            </p>
          </aside>
        </div>
      </div>
    </section>
  )
}
