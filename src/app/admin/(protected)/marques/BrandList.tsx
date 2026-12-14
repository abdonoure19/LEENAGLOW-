'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState, useTransition } from 'react'
import { brandPath } from '@/lib/collaborations'
import type { AdminBrandRow } from '@/lib/db/queries/admin-brands'
import { deleteBrandAction, reorderBrandsAction, toggleBrandActiveAction } from './actions'
import styles from './Brands.module.css'

export function BrandList({ initialBrands }: { initialBrands: AdminBrandRow[] }) {
  const router = useRouter()
  const [brands, setBrands] = useState(initialBrands)
  const [pending, startTransition] = useTransition()
  const [message, setMessage] = useState<{ type: 'ok' | 'err'; text: string } | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<AdminBrandRow | null>(null)
  const [confirmName, setConfirmName] = useState('')
  const [dragIndex, setDragIndex] = useState<number | null>(null)

  function moveBrand(index: number, targetIndex: number) {
    if (targetIndex < 0 || targetIndex >= brands.length || index === targetIndex) return
    const next = [...brands]
    const [moved] = next.splice(index, 1)
    if (!moved) return
    next.splice(targetIndex, 0, moved)
    setBrands(next)
    setMessage(null)

    startTransition(async () => {
      const res = await reorderBrandsAction(next.map((b) => b.id))
      if (!res.ok) {
        setBrands(brands)
        setMessage({ type: 'err', text: res.message })
      } else {
        setMessage({ type: 'ok', text: 'Ordre d’affichage enregistré.' })
        router.refresh()
      }
    })
  }

  function handleToggleActive(brand: AdminBrandRow) {
    setMessage(null)
    startTransition(async () => {
      const res = await toggleBrandActiveAction(brand.id, !brand.isActive)
      if (!res.ok) {
        setMessage({ type: 'err', text: res.message })
        return
      }
      setBrands((prev) => prev.map((b) => (b.id === brand.id ? { ...b, isActive: res.data.isActive } : b)))
      setMessage({
        type: 'ok',
        text: res.data.isActive
          ? `« ${brand.name} » est maintenant active sur le site.`
          : `« ${brand.name} » est masquée du site public (ses contenus restent conservés).`,
      })
      router.refresh()
    })
  }

  function handleDelete(mode: 'deactivate' | 'detach' | 'delete') {
    if (!deleteTarget) return
    setMessage(null)
    startTransition(async () => {
      const res = await deleteBrandAction({
        id: deleteTarget.id,
        mode,
        confirmName: mode === 'deactivate' ? undefined : confirmName,
      })
      if (!res.ok) {
        setMessage({ type: 'err', text: res.message })
        return
      }
      if (mode === 'deactivate') {
        setBrands((prev) => prev.map((b) => (b.id === deleteTarget.id ? { ...b, isActive: false } : b)))
        setMessage({ type: 'ok', text: `« ${deleteTarget.name} » a été désactivée.` })
      } else {
        setBrands((prev) => prev.filter((b) => b.id !== deleteTarget.id))
        setMessage({
          type: 'ok',
          text:
            mode === 'detach'
              ? `« ${deleteTarget.name} » a été supprimée et ses contenus ont été détachés en brouillons généraux.`
              : `« ${deleteTarget.name} » a été supprimée.`,
        })
      }
      setDeleteTarget(null)
      setConfirmName('')
      router.refresh()
    })
  }

  return (
    <>
      <div className={styles.topBar}>
        <header className={styles.header}>
          <span className="kick">Partenaires</span>
          <h1 className={styles.title}>Marques partenaires</h1>
          <p className={styles.subtitle}>
            Gérez les marques affichées sur le site et l’ordre de présentation.
          </p>
        </header>

        <Link href="/admin/marques/nouvelle" className={styles.primaryBtn}>
          + Ajouter une marque
        </Link>
      </div>

      {message ? (
        <p
          className={message.type === 'ok' ? styles.bannerSuccess : styles.bannerError}
          role={message.type === 'err' ? 'alert' : 'status'}
          aria-live="polite"
        >
          {message.text}
        </p>
      ) : null}

      {brands.length === 0 ? (
        <section className={styles.emptyCard}>
          <h2 style={{ fontSize: 24 }}>Aucune marque enregistrée</h2>
          <p className={styles.subtitle}>Ajoutez une première marque partenaire pour créer sa page dédiée.</p>
          <Link href="/admin/marques/nouvelle" className={styles.primaryBtn}>
            + Ajouter une marque
          </Link>
        </section>
      ) : (
        <ul className={styles.list} aria-label="Liste des marques partenaires">
          {brands.map((brand, index) => (
            <li
              key={brand.id}
              className={styles.row}
              data-active={brand.isActive ? 'true' : 'false'}
              draggable={!pending}
              onDragStart={() => setDragIndex(index)}
              onDragOver={(e) => e.preventDefault()}
              onDrop={() => {
                if (dragIndex !== null) moveBrand(dragIndex, index)
                setDragIndex(null)
              }}
            >
              <div className={styles.logoBox} aria-hidden="true">
                {brand.logoUrl ? (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img src={brand.logoUrl} alt="" />
                ) : (
                  <span>{brand.name.slice(0, 1).toUpperCase()}</span>
                )}
              </div>

              <div className={styles.info}>
                <div className={styles.nameLine}>
                  <strong className={styles.brandName}>{brand.name}</strong>
                  <span className={brand.isActive ? styles.badgeActive : styles.badgeInactive}>
                    {brand.isActive ? 'Active' : 'Inactive'}
                  </span>
                </div>
                <div className={styles.metaLine}>
                  <span>/{brand.slug}</span>
                  {brand.category ? <span>{brand.category}</span> : null}
                  <span>
                    {brand.contentCount} contenu{brand.contentCount > 1 ? 's' : ''}
                  </span>
                  {brand.isActive ? (
                    <a href={brandPath(brand.slug)} target="_blank" rel="noopener noreferrer">
                      Voir la page ↗
                    </a>
                  ) : null}
                </div>
              </div>

              <div className={styles.actions}>
                <button
                  type="button"
                  className={styles.iconBtn}
                  onClick={() => moveBrand(index, index - 1)}
                  disabled={pending || index === 0}
                  aria-label={`Monter ${brand.name}`}
                >
                  ↑
                </button>
                <button
                  type="button"
                  className={styles.iconBtn}
                  onClick={() => moveBrand(index, index + 1)}
                  disabled={pending || index === brands.length - 1}
                  aria-label={`Descendre ${brand.name}`}
                >
                  ↓
                </button>
                <button
                  type="button"
                  className={styles.secondaryBtn}
                  onClick={() => handleToggleActive(brand)}
                  disabled={pending}
                >
                  {brand.isActive ? 'Désactiver' : 'Activer'}
                </button>
                <Link href={`/admin/marques/${brand.id}`} className={styles.secondaryBtn}>
                  Modifier
                </Link>
                <button
                  type="button"
                  className={styles.dangerBtn}
                  onClick={() => {
                    setDeleteTarget(brand)
                    setConfirmName('')
                    setMessage(null)
                  }}
                  disabled={pending}
                >
                  Supprimer
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {deleteTarget ? (
        <section
          className={styles.deletePanel}
          role="dialog"
          aria-modal="false"
          aria-labelledby="delete-brand-title"
        >
          <h2 id="delete-brand-title" style={{ fontSize: 24 }}>
            Supprimer « {deleteTarget.name} » ?
          </h2>
          <p className={styles.subtitle}>
            {deleteTarget.contentCount > 0
              ? `Cette marque possède ${deleteTarget.contentCount} contenu(s) associé(s). La base interdit de supprimer silencieusement des contenus : vous pouvez soit la désactiver (recommandé, tout est conservé), soit détacher ses contenus en brouillons généraux puis supprimer la marque.`
              : 'Cette marque n’a aucun contenu associé. Vous pouvez la désactiver ou la supprimer définitivement.'}
          </p>

          <div className={styles.field}>
            <label htmlFor="confirm-brand-name" className={styles.label}>
              Pour supprimer définitivement, saisissez le nom exact : <strong>{deleteTarget.name}</strong>
            </label>
            <input
              id="confirm-brand-name"
              type="text"
              className={styles.input}
              value={confirmName}
              onChange={(e) => setConfirmName(e.target.value)}
              disabled={pending}
            />
          </div>

          <div className={styles.deleteActions}>
            <button
              type="button"
              className={styles.primaryBtn}
              onClick={() => handleDelete('deactivate')}
              disabled={pending}
            >
              Désactiver (recommandé)
            </button>
            {deleteTarget.contentCount > 0 ? (
              <button
                type="button"
                className={styles.dangerBtn}
                onClick={() => handleDelete('detach')}
                disabled={pending || confirmName !== deleteTarget.name}
              >
                Détacher les contenus et supprimer
              </button>
            ) : (
              <button
                type="button"
                className={styles.dangerBtn}
                onClick={() => handleDelete('delete')}
                disabled={pending || confirmName !== deleteTarget.name}
              >
                Supprimer définitivement
              </button>
            )}
            <button
              type="button"
              className={styles.secondaryBtn}
              onClick={() => {
                setDeleteTarget(null)
                setConfirmName('')
              }}
              disabled={pending}
            >
              Annuler
            </button>
          </div>
        </section>
      ) : null}
    </>
  )
}
