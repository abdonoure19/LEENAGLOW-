'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useId, useMemo, useState, useTransition } from 'react'
import type { AdminBrandOption, AdminPortfolioItemRow } from '@/lib/db/queries/admin-portfolio'
import { CONTENT_TYPE_LABELS, CONTENT_TYPES, type ContentType } from '@/lib/domain'
import { formatDateLong } from '@/lib/format'
import {
  deletePortfolioItemAction,
  reorderPortfolioItemsAction,
  togglePortfolioPublishedAction,
} from './actions'
import styles from './Portfolio.module.css'

type PortfolioListProps = {
  initialItems: AdminPortfolioItemRow[]
  brands: AdminBrandOption[]
}

export function PortfolioList({ initialItems, brands }: PortfolioListProps) {
  const router = useRouter()
  const [items, setItems] = useState(initialItems)
  const [pending, startTransition] = useTransition()
  const [message, setMessage] = useState<{ type: 'ok' | 'err'; text: string } | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<AdminPortfolioItemRow | null>(null)

  const [statusFilter, setStatusFilter] = useState<'all' | 'published' | 'draft'>('all')
  const [typeFilter, setTypeFilter] = useState<ContentType | 'all'>('all')
  const [brandFilter, setBrandFilter] = useState<string>('all')
  const [search, setSearch] = useState('')

  const statusId = useId()
  const typeId = useId()
  const brandId = useId()
  const searchId = useId()

  const isFiltered =
    statusFilter !== 'all' || typeFilter !== 'all' || brandFilter !== 'all' || search.trim() !== ''

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase()
    return items.filter((item) => {
      if (statusFilter === 'published' && !item.isPublished) return false
      if (statusFilter === 'draft' && item.isPublished) return false
      if (typeFilter !== 'all' && item.contentType !== typeFilter) return false
      if (brandFilter === 'independent' && item.brandId !== null) return false
      if (brandFilter !== 'all' && brandFilter !== 'independent' && item.brandId !== brandFilter) return false
      if (q) {
        const hay = `${item.title} ${item.brandName ?? ''}`.toLowerCase()
        if (!hay.includes(q)) return false
      }
      return true
    })
  }, [items, statusFilter, typeFilter, brandFilter, search])

  function moveItem(index: number, targetIndex: number) {
    if (isFiltered || targetIndex < 0 || targetIndex >= items.length || index === targetIndex) return
    const next = [...items]
    const [moved] = next.splice(index, 1)
    if (!moved) return
    next.splice(targetIndex, 0, moved)
    setItems(next)
    setMessage(null)

    startTransition(async () => {
      const res = await reorderPortfolioItemsAction(next.map((it) => it.id))
      if (!res.ok) {
        setItems(items)
        setMessage({ type: 'err', text: res.message })
      } else {
        setMessage({ type: 'ok', text: 'Ordre du portfolio enregistré.' })
        router.refresh()
      }
    })
  }

  function handleTogglePublished(item: AdminPortfolioItemRow) {
    setMessage(null)
    startTransition(async () => {
      const res = await togglePortfolioPublishedAction(item.id, !item.isPublished)
      if (!res.ok) {
        setMessage({ type: 'err', text: res.message })
        return
      }
      setItems((prev) => prev.map((it) => (it.id === item.id ? { ...it, isPublished: res.data.isPublished } : it)))
      setMessage({
        type: 'ok',
        text: res.data.isPublished
          ? `« ${item.title} » est maintenant publié.`
          : `« ${item.title} » est repassé en brouillon.`,
      })
      router.refresh()
    })
  }

  function handleDeleteConfirm() {
    if (!deleteTarget) return
    setMessage(null)
    startTransition(async () => {
      const res = await deletePortfolioItemAction(deleteTarget.id)
      if (!res.ok) {
        setMessage({ type: 'err', text: res.message })
        return
      }
      setItems((prev) => prev.filter((it) => it.id !== deleteTarget.id))
      setMessage({ type: 'ok', text: `« ${deleteTarget.title} » a été supprimé.` })
      setDeleteTarget(null)
      router.refresh()
    })
  }

  return (
    <>
      <div className={styles.topBar}>
        <header className={styles.header}>
          <span className="kick">Réalisations</span>
          <h1 className={styles.title}>Contenus du portfolio</h1>
          <p className={styles.subtitle}>
            Gérez vos Reels, vidéos TikTok, Stories, Highlights, photos UGC et unboxings.
          </p>
        </header>

        <Link href="/admin/portfolio/nouveau" className={styles.primaryBtn}>
          + Ajouter un contenu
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

      <section className={styles.filtersCard} aria-label="Filtrer les contenus">
        <div className={styles.field}>
          <label htmlFor={statusId} className={styles.label}>
            Statut
          </label>
          <select
            id={statusId}
            className={styles.select}
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'all' | 'published' | 'draft')}
          >
            <option value="all">Tous les statuts</option>
            <option value="published">Publiés</option>
            <option value="draft">Brouillons</option>
          </select>
        </div>

        <div className={styles.field}>
          <label htmlFor={typeId} className={styles.label}>
            Type
          </label>
          <select
            id={typeId}
            className={styles.select}
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value as ContentType | 'all')}
          >
            <option value="all">Tous les types</option>
            {CONTENT_TYPES.map((t) => (
              <option key={t} value={t}>
                {CONTENT_TYPE_LABELS[t]}
              </option>
            ))}
          </select>
        </div>

        <div className={styles.field}>
          <label htmlFor={brandId} className={styles.label}>
            Marque
          </label>
          <select
            id={brandId}
            className={styles.select}
            value={brandFilter}
            onChange={(e) => setBrandFilter(e.target.value)}
          >
            <option value="all">Toutes les marques</option>
            <option value="independent">Contenus indépendants</option>
            {brands.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
                {!b.isActive ? ' (inactive)' : ''}
              </option>
            ))}
          </select>
        </div>

        <div className={styles.field}>
          <label htmlFor={searchId} className={styles.label}>
            Recherche
          </label>
          <input
            id={searchId}
            type="search"
            className={styles.input}
            placeholder="Titre ou marque…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </section>

      {filteredItems.length === 0 ? (
        <section className={styles.emptyCard}>
          <h2 style={{ fontSize: 24 }}>
            {items.length === 0 ? 'Aucun contenu enregistré' : 'Aucun contenu ne correspond aux filtres'}
          </h2>
          <p className={styles.subtitle}>
            {items.length === 0
              ? 'Ajoutez un premier Reel, une vidéo TikTok ou une photo UGC.'
              : 'Modifiez les filtres ou réinitialisez la recherche.'}
          </p>
          {items.length === 0 ? (
            <Link href="/admin/portfolio/nouveau" className={styles.primaryBtn}>
              + Ajouter un contenu
            </Link>
          ) : (
            <button
              type="button"
              className={styles.secondaryBtn}
              onClick={() => {
                setStatusFilter('all')
                setTypeFilter('all')
                setBrandFilter('all')
                setSearch('')
              }}
            >
              Réinitialiser les filtres
            </button>
          )}
        </section>
      ) : (
        <ul className={styles.list} aria-label="Liste des contenus du portfolio">
          {filteredItems.map((item, index) => (
            <li
              key={item.id}
              className={styles.row}
              data-published={item.isPublished ? 'true' : 'false'}
            >
              <div className={styles.thumbBox} aria-hidden="true">
                {item.thumbnailUrl ? (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img src={item.thumbnailUrl} alt="" />
                ) : (
                  <span>9:16</span>
                )}
              </div>

              <div className={styles.info}>
                <div className={styles.titleLine}>
                  <strong className={styles.itemTitle}>{item.title}</strong>
                  <span className={item.isPublished ? styles.badgePublished : styles.badgeDraft}>
                    {item.isPublished ? 'Publié' : 'Brouillon'}
                  </span>
                  {item.showInGeneralPortfolio ? <span className={styles.badgeTag}>Portfolio général</span> : null}
                </div>
                <div className={styles.metaLine}>
                  <span>{CONTENT_TYPE_LABELS[item.contentType]}</span>
                  <span>
                    {item.brandName
                      ? `${item.brandName}${item.brandIsActive === false ? ' (inactive)' : ''}`
                      : 'Contenu indépendant'}
                  </span>
                  <span>Ordre {item.displayOrder}</span>
                  <span>Modifié le {formatDateLong(item.updatedAt)}</span>
                </div>
              </div>

              <div className={styles.actions}>
                {!isFiltered ? (
                  <>
                    <button
                      type="button"
                      className={styles.iconBtn}
                      onClick={() => moveItem(index, index - 1)}
                      disabled={pending || index === 0}
                      aria-label={`Monter ${item.title}`}
                    >
                      ↑
                    </button>
                    <button
                      type="button"
                      className={styles.iconBtn}
                      onClick={() => moveItem(index, index + 1)}
                      disabled={pending || index === filteredItems.length - 1}
                      aria-label={`Descendre ${item.title}`}
                    >
                      ↓
                    </button>
                  </>
                ) : null}
                <button
                  type="button"
                  className={styles.secondaryBtn}
                  onClick={() => handleTogglePublished(item)}
                  disabled={pending}
                >
                  {item.isPublished ? 'Dépublier' : 'Publier'}
                </button>
                <Link href={`/admin/portfolio/${item.id}`} className={styles.secondaryBtn}>
                  Modifier
                </Link>
                <button
                  type="button"
                  className={styles.dangerBtn}
                  onClick={() => {
                    setDeleteTarget(item)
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
          aria-labelledby="delete-portfolio-title"
        >
          <h2 id="delete-portfolio-title" style={{ fontSize: 24 }}>
            Supprimer « {deleteTarget.title} » ?
          </h2>
          <p className={styles.subtitle}>
            Cette action supprime définitivement la réalisation du portfolio. Sa miniature sera supprimée uniquement si
            aucun autre contenu ne l’utilise.
          </p>
          <div className={styles.deleteActions}>
            <button type="button" className={styles.dangerBtn} onClick={handleDeleteConfirm} disabled={pending}>
              Confirmer la suppression
            </button>
            <button
              type="button"
              className={styles.secondaryBtn}
              onClick={() => setDeleteTarget(null)}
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
