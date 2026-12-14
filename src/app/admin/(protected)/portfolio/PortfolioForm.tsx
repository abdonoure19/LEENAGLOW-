'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useActionState, useEffect, useId, useState } from 'react'
import { ImageUpload } from '@/components/admin/ImageUpload'
import { ContentCard } from '@/components/public/ContentCard'
import type { AdminBrandOption, AdminPortfolioItemRow } from '@/lib/db/queries/admin-portfolio'
import {
  CATEGORIES,
  CATEGORY_LABELS,
  CONTENT_TYPE_LABELS,
  CONTENT_TYPES,
  PLATFORM_BY_CONTENT_TYPE,
  PLATFORM_LABELS,
  PLATFORMS,
  type Category,
  type ContentType,
  type Platform,
} from '@/lib/domain'
import type { ActionResult } from '@/lib/errors'
import { createPortfolioItemAction, updatePortfolioItemAction } from './actions'
import styles from './Portfolio.module.css'

type PortfolioFormProps = {
  mode: 'create' | 'edit'
  brands: AdminBrandOption[]
  initialItem?: AdminPortfolioItemRow
  defaultOrder?: number
}

export function PortfolioForm({ mode, brands, initialItem, defaultOrder = 1 }: PortfolioFormProps) {
  const router = useRouter()
  const actionFn =
    mode === 'edit' && initialItem
      ? updatePortfolioItemAction.bind(null, initialItem.id)
      : createPortfolioItemAction

  const [state, formAction, pending] = useActionState<ActionResult<AdminPortfolioItemRow> | null, FormData>(
    actionFn,
    null,
  )

  const [title, setTitle] = useState(initialItem?.title ?? '')
  const [brandId, setBrandId] = useState(initialItem?.brandId ?? '')
  const [contentType, setContentType] = useState<ContentType>(initialItem?.contentType ?? 'instagram_reel')
  const [platform, setPlatform] = useState<Platform>(initialItem?.platform ?? 'instagram')
  const [category, setCategory] = useState<Category>(initialItem?.category ?? 'skincare')
  const [externalUrl, setExternalUrl] = useState(initialItem?.externalUrl ?? '')
  const [publicationDate, setPublicationDate] = useState(initialItem?.publicationDate ?? '')
  const [thumbnailUrl, setThumbnailUrl] = useState<string | null>(initialItem?.thumbnailUrl ?? null)

  const fieldErrors = state && !state.ok ? state.fieldErrors : undefined
  const imposedPlatform = PLATFORM_BY_CONTENT_TYPE[contentType]

  const titleId = useId()
  const brandSelectId = useId()
  const typeSelectId = useId()
  const platformSelectId = useId()
  const categorySelectId = useId()
  const urlId = useId()
  const dateId = useId()
  const orderId = useId()
  const descId = useId()
  const generalId = useId()
  const publishedId = useId()

  useEffect(() => {
    if (state?.ok && mode === 'create') {
      router.push('/admin/portfolio')
      router.refresh()
    }
  }, [state, mode, router])

  function handleTypeChange(nextType: ContentType) {
    setContentType(nextType)
    const forced = PLATFORM_BY_CONTENT_TYPE[nextType]
    if (forced) setPlatform(forced)
  }

  const selectedBrand = brands.find((b) => b.id === brandId) ?? null
  const previewItem = {
    id: initialItem?.id ?? 'preview',
    title: title.trim() || 'Titre de la réalisation',
    description: null,
    contentType,
    platform: imposedPlatform ?? platform,
    externalUrl: externalUrl.trim().startsWith('https://') ? externalUrl.trim() : null,
    thumbnailUrl,
    category,
    publicationDate: publicationDate || null,
    brand: selectedBrand ? { name: selectedBrand.name, slug: selectedBrand.slug } : null,
  }

  return (
    <>
      <div className={styles.topBar}>
        <header className={styles.header}>
          <span className="kick">Contenus du portfolio</span>
          <h1 className={styles.title}>
            {mode === 'create' ? 'Ajouter un contenu' : `Modifier « ${initialItem?.title ?? ''} »`}
          </h1>
          <p className={styles.subtitle}>
            {mode === 'create'
              ? 'Les nouveaux contenus sont créés en brouillon par défaut et n’apparaissent publiquement qu’après publication.'
              : 'Modifiez les informations, la miniature ou la visibilité de ce contenu.'}
          </p>
        </header>

        <Link href="/admin/portfolio" className={styles.secondaryBtn}>
          ← Retour au portfolio
        </Link>
      </div>

      <div className={styles.formLayout}>
        <section className={styles.card}>
          <form action={formAction} className={styles.form} noValidate>
            {state && !state.ok ? (
              <p className={styles.bannerError} role="alert" aria-live="polite">
                {state.message}
              </p>
            ) : null}

            {state?.ok && mode === 'edit' ? (
              <p className={styles.bannerSuccess} role="status" aria-live="polite">
                Contenu enregistré et caches publics mis à jour.
              </p>
            ) : null}

            <div className={styles.grid2}>
              <div className={styles.field}>
                <label htmlFor={titleId} className={styles.label}>
                  Titre
                </label>
                <input
                  id={titleId}
                  name="title"
                  type="text"
                  required
                  className={styles.input}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  aria-invalid={fieldErrors?.title ? 'true' : undefined}
                  disabled={pending}
                />
                {fieldErrors?.title?.[0] ? <p className={styles.fieldError}>{fieldErrors.title[0]}</p> : null}
              </div>

              <div className={styles.field}>
                <label htmlFor={brandSelectId} className={styles.label}>
                  Marque associée
                </label>
                <select
                  id={brandSelectId}
                  name="brandId"
                  className={styles.select}
                  value={brandId}
                  onChange={(e) => setBrandId(e.target.value)}
                  aria-invalid={fieldErrors?.brandId ? 'true' : undefined}
                  disabled={pending}
                >
                  <option value="">Contenu indépendant (portfolio général)</option>
                  {brands.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name}
                      {!b.isActive ? ' (inactive)' : ''}
                    </option>
                  ))}
                </select>
                {fieldErrors?.brandId?.[0] ? <p className={styles.fieldError}>{fieldErrors.brandId[0]}</p> : null}
              </div>
            </div>

            <div className={styles.grid2}>
              <div className={styles.field}>
                <label htmlFor={typeSelectId} className={styles.label}>
                  Type de contenu
                </label>
                <select
                  id={typeSelectId}
                  name="contentType"
                  className={styles.select}
                  value={contentType}
                  onChange={(e) => handleTypeChange(e.target.value as ContentType)}
                  aria-invalid={fieldErrors?.contentType ? 'true' : undefined}
                  disabled={pending}
                >
                  {CONTENT_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {CONTENT_TYPE_LABELS[t]}
                    </option>
                  ))}
                </select>
                {fieldErrors?.contentType?.[0] ? (
                  <p className={styles.fieldError}>{fieldErrors.contentType[0]}</p>
                ) : null}
              </div>

              <div className={styles.field}>
                <label htmlFor={platformSelectId} className={styles.label}>
                  Plateforme
                </label>
                <select
                  id={platformSelectId}
                  name="platform"
                  className={styles.select}
                  value={imposedPlatform ?? platform}
                  onChange={(e) => setPlatform(e.target.value as Platform)}
                  aria-invalid={fieldErrors?.platform ? 'true' : undefined}
                  disabled={pending}
                >
                  {PLATFORMS.map((p) => (
                    <option key={p} value={p} disabled={Boolean(imposedPlatform && p !== imposedPlatform)}>
                      {PLATFORM_LABELS[p]}
                    </option>
                  ))}
                </select>
                {imposedPlatform ? (
                  <p className={styles.hint}>Plateforme imposée par ce type de contenu.</p>
                ) : null}
                {fieldErrors?.platform?.[0] ? <p className={styles.fieldError}>{fieldErrors.platform[0]}</p> : null}
              </div>
            </div>

            <div className={styles.grid2}>
              <div className={styles.field}>
                <label htmlFor={categorySelectId} className={styles.label}>
                  Catégorie
                </label>
                <select
                  id={categorySelectId}
                  name="category"
                  className={styles.select}
                  value={category}
                  onChange={(e) => setCategory(e.target.value as Category)}
                  aria-invalid={fieldErrors?.category ? 'true' : undefined}
                  disabled={pending}
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {CATEGORY_LABELS[c]}
                    </option>
                  ))}
                </select>
                {fieldErrors?.category?.[0] ? <p className={styles.fieldError}>{fieldErrors.category[0]}</p> : null}
              </div>

              <div className={styles.field}>
                <label htmlFor={urlId} className={styles.label}>
                  Lien de la publication (https)
                </label>
                <input
                  id={urlId}
                  name="externalUrl"
                  type="url"
                  placeholder="https://www.instagram.com/reel/..."
                  className={styles.input}
                  value={externalUrl}
                  onChange={(e) => setExternalUrl(e.target.value)}
                  aria-invalid={fieldErrors?.externalUrl ? 'true' : undefined}
                  disabled={pending}
                />
                {fieldErrors?.externalUrl?.[0] ? (
                  <p className={styles.fieldError}>{fieldErrors.externalUrl[0]}</p>
                ) : null}
              </div>
            </div>

            <ImageUpload
              name="thumbnailUrl"
              kind="thumbnail"
              label="Miniature / visuel (facultatif)"
              initialUrl={initialItem?.thumbnailUrl ?? null}
              onChange={(url) => setThumbnailUrl(url)}
              hint="JPEG, PNG, WebP ou AVIF. Optimisée en WebP (ratio conservé, max 1080 × 1920 px)."
            />

            <div className={styles.grid2}>
              <div className={styles.field}>
                <label htmlFor={dateId} className={styles.label}>
                  Date de publication (facultatif)
                </label>
                <input
                  id={dateId}
                  name="publicationDate"
                  type="date"
                  className={styles.input}
                  value={publicationDate}
                  onChange={(e) => setPublicationDate(e.target.value)}
                  aria-invalid={fieldErrors?.publicationDate ? 'true' : undefined}
                  disabled={pending}
                />
                {fieldErrors?.publicationDate?.[0] ? (
                  <p className={styles.fieldError}>{fieldErrors.publicationDate[0]}</p>
                ) : null}
              </div>

              <div className={styles.field}>
                <label htmlFor={orderId} className={styles.label}>
                  Ordre d’affichage
                </label>
                <input
                  id={orderId}
                  name="displayOrder"
                  type="number"
                  min={0}
                  className={styles.input}
                  defaultValue={initialItem?.displayOrder ?? defaultOrder}
                  aria-invalid={fieldErrors?.displayOrder ? 'true' : undefined}
                  disabled={pending}
                />
                {fieldErrors?.displayOrder?.[0] ? (
                  <p className={styles.fieldError}>{fieldErrors.displayOrder[0]}</p>
                ) : null}
              </div>
            </div>

            <div className={styles.field}>
              <label htmlFor={descId} className={styles.label}>
                Description (facultatif)
              </label>
              <textarea
                id={descId}
                name="description"
                className={styles.textarea}
                defaultValue={initialItem?.description ?? ''}
                aria-invalid={fieldErrors?.description ? 'true' : undefined}
                disabled={pending}
              />
              {fieldErrors?.description?.[0] ? (
                <p className={styles.fieldError}>{fieldErrors.description[0]}</p>
              ) : null}
            </div>

            <label htmlFor={generalId} className={styles.checkboxRow}>
              <input
                id={generalId}
                name="showInGeneralPortfolio"
                type="checkbox"
                defaultChecked={initialItem ? initialItem.showInGeneralPortfolio : true}
                disabled={pending}
              />
              <span>Afficher dans le portfolio général de l’accueil</span>
            </label>

            <label htmlFor={publishedId} className={styles.checkboxRow}>
              <input
                id={publishedId}
                name="isPublished"
                type="checkbox"
                defaultChecked={initialItem ? initialItem.isPublished : false}
                disabled={pending}
              />
              <span>Publier ce contenu (visible publiquement)</span>
            </label>

            <div className={styles.formFooter}>
              <Link href="/admin/portfolio" className={styles.secondaryBtn}>
                Annuler
              </Link>
              <button type="submit" className={styles.primaryBtn} disabled={pending}>
                {pending
                  ? 'Enregistrement…'
                  : mode === 'create'
                    ? 'Créer le contenu'
                    : 'Enregistrer les modifications'}
              </button>
            </div>
          </form>
        </section>

        <aside className={styles.previewCard} aria-label="Aperçu de la carte publique">
          <h2 className={styles.previewTitle}>Aperçu de la carte</h2>
          <ContentCard
            item={previewItem}
            layout="grid"
            format={contentType === 'ugc_photo' ? 'photo' : 'portrait'}
            showBrand={Boolean(previewItem.brand)}
          />
        </aside>
      </div>
    </>
  )
}
