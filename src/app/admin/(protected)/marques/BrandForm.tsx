'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useActionState, useEffect, useId, useState } from 'react'
import { ImageUpload } from '@/components/admin/ImageUpload'
import { brandPath } from '@/lib/collaborations'
import type { AdminBrandRow } from '@/lib/db/queries/admin-brands'
import type { ActionResult } from '@/lib/errors'
import { slugify } from '@/lib/slug'
import { createBrandAction, updateBrandAction } from './actions'
import styles from './Brands.module.css'

type BrandFormProps = {
  mode: 'create' | 'edit'
  initialBrand?: AdminBrandRow
  defaultOrder?: number
}

export function BrandForm({ mode, initialBrand, defaultOrder = 1 }: BrandFormProps) {
  const router = useRouter()
  const actionFn =
    mode === 'edit' && initialBrand ? updateBrandAction.bind(null, initialBrand.id) : createBrandAction

  const [state, formAction, pending] = useActionState<ActionResult<AdminBrandRow> | null, FormData>(
    actionFn,
    null,
  )

  const [name, setName] = useState(initialBrand?.name ?? '')
  const [slug, setSlug] = useState(initialBrand?.slug ?? '')
  const [slugEdited, setSlugEdited] = useState(mode === 'edit')

  const fieldErrors = state && !state.ok ? state.fieldErrors : undefined
  const nameId = useId()
  const slugId = useId()
  const categoryId = useId()
  const orderId = useId()
  const descId = useId()
  const activeId = useId()

  useEffect(() => {
    if (state?.ok && mode === 'create') {
      router.push('/admin/marques')
      router.refresh()
    }
  }, [state, mode, router])

  function handleNameChange(value: string) {
    setName(value)
    if (!slugEdited) {
      setSlug(slugify(value))
    }
  }

  return (
    <>
      <div className={styles.topBar}>
        <header className={styles.header}>
          <span className="kick">Marques partenaires</span>
          <h1 className={styles.title}>
            {mode === 'create' ? 'Ajouter une marque' : `Modifier « ${initialBrand?.name ?? ''} »`}
          </h1>
          <p className={styles.subtitle}>
            {mode === 'create'
              ? 'La page de collaboration sera accessible automatiquement dès que la marque est active.'
              : 'Mettez à jour l’identité et la visibilité de cette marque partenaire.'}
          </p>
        </header>

        <Link href="/admin/marques" className={styles.secondaryBtn}>
          ← Retour aux marques
        </Link>
      </div>

      <section className={styles.card}>
        <form action={formAction} className={styles.form} noValidate>
          {state && !state.ok ? (
            <p className={styles.bannerError} role="alert" aria-live="polite">
              {state.message}
            </p>
          ) : null}

          {state?.ok && mode === 'edit' ? (
            <p className={styles.bannerSuccess} role="status" aria-live="polite">
              Marque enregistrée.{' '}
              {state.data.isActive ? (
                <a href={brandPath(state.data.slug)} target="_blank" rel="noopener noreferrer">
                  Voir la page publique ↗
                </a>
              ) : null}
            </p>
          ) : null}

          <div className={styles.grid2}>
            <div className={styles.field}>
              <label htmlFor={nameId} className={styles.label}>
                Nom de la marque
              </label>
              <input
                id={nameId}
                name="name"
                type="text"
                required
                className={styles.input}
                value={name}
                onChange={(e) => handleNameChange(e.target.value)}
                aria-invalid={fieldErrors?.name ? 'true' : undefined}
                disabled={pending}
              />
              {fieldErrors?.name?.[0] ? <p className={styles.fieldError}>{fieldErrors.name[0]}</p> : null}
            </div>

            <div className={styles.field}>
              <label htmlFor={slugId} className={styles.label}>
                Slug (adresse de la page)
              </label>
              <input
                id={slugId}
                name="slug"
                type="text"
                required
                className={styles.input}
                value={slug}
                onChange={(e) => {
                  setSlugEdited(true)
                  setSlug(e.target.value)
                }}
                aria-invalid={fieldErrors?.slug ? 'true' : undefined}
                disabled={pending}
              />
              <p className={styles.hint}>Aperçu : {slug ? brandPath(slug) : '/collaborations/...'}</p>
              {fieldErrors?.slug?.[0] ? <p className={styles.fieldError}>{fieldErrors.slug[0]}</p> : null}
            </div>
          </div>

          <ImageUpload
            name="logoUrl"
            kind="logo"
            label="Logo de la marque (facultatif)"
            initialUrl={initialBrand?.logoUrl ?? null}
            hint="JPEG, PNG, WebP ou AVIF. Optimisé automatiquement en WebP (max 600 × 600 px)."
          />

          <div className={styles.grid2}>
            <div className={styles.field}>
              <label htmlFor={categoryId} className={styles.label}>
                Catégorie / secteur (facultatif)
              </label>
              <input
                id={categoryId}
                name="category"
                type="text"
                className={styles.input}
                defaultValue={initialBrand?.category ?? ''}
                placeholder="ex. Skincare"
                aria-invalid={fieldErrors?.category ? 'true' : undefined}
                disabled={pending}
              />
              {fieldErrors?.category?.[0] ? <p className={styles.fieldError}>{fieldErrors.category[0]}</p> : null}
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
                defaultValue={initialBrand?.displayOrder ?? defaultOrder}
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
              Description courte (facultatif)
            </label>
            <textarea
              id={descId}
              name="description"
              className={styles.textarea}
              defaultValue={initialBrand?.description ?? ''}
              aria-invalid={fieldErrors?.description ? 'true' : undefined}
              disabled={pending}
            />
            {fieldErrors?.description?.[0] ? (
              <p className={styles.fieldError}>{fieldErrors.description[0]}</p>
            ) : null}
          </div>

          <label htmlFor={activeId} className={styles.checkboxRow}>
            <input
              id={activeId}
              name="isActive"
              type="checkbox"
              defaultChecked={initialBrand ? initialBrand.isActive : true}
              disabled={pending}
            />
            <span>Marque active (visible sur le site public et dans les collaborations)</span>
          </label>

          <div className={styles.formFooter}>
            <Link href="/admin/marques" className={styles.secondaryBtn}>
              Annuler
            </Link>
            <button type="submit" className={styles.primaryBtn} disabled={pending}>
              {pending ? 'Enregistrement…' : mode === 'create' ? 'Créer la marque' : 'Enregistrer les modifications'}
            </button>
          </div>
        </form>
      </section>
    </>
  )
}
