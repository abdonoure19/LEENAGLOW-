'use server'

import { updateTag } from 'next/cache'
import { requireAdmin } from '@/lib/auth/guard'
import { CACHE_TAGS } from '@/lib/cache-tags'
import {
  type AdminPortfolioItemRow,
  createAdminPortfolioItem,
  deleteAdminPortfolioItem,
  getBrandSlugsByIds,
  reorderAdminPortfolioItems,
  setPortfolioItemPublished,
  updateAdminPortfolioItem,
} from '@/lib/db/queries/admin-portfolio'
import { type ActionResult, runAction } from '@/lib/errors'
import { portfolioItemSaveSchema, reorderIdsSchema } from '@/lib/validation/schemas'

async function invalidatePortfolioCaches(brandIds: Array<string | null | undefined>) {
  updateTag(CACHE_TAGS.portfolio)
  updateTag(CACHE_TAGS.brands)
  const slugs = await getBrandSlugsByIds(brandIds)
  for (const slug of slugs) {
    updateTag(CACHE_TAGS.brand(slug))
  }
}

function parsePortfolioFormData(formData: FormData) {
  return portfolioItemSaveSchema.parse({
    brandId: formData.get('brandId') ?? '',
    title: formData.get('title') ?? '',
    description: formData.get('description') ?? '',
    contentType: formData.get('contentType') ?? '',
    platform: formData.get('platform') ?? '',
    externalUrl: formData.get('externalUrl') ?? '',
    thumbnailUrl: formData.get('thumbnailUrl') ?? '',
    category: formData.get('category') ?? '',
    publicationDate: formData.get('publicationDate') ?? '',
    displayOrder: formData.get('displayOrder') ?? 0,
    isPublished: formData.get('isPublished') === 'on' || formData.get('isPublished') === 'true',
    showInGeneralPortfolio:
      formData.get('showInGeneralPortfolio') === 'on' || formData.get('showInGeneralPortfolio') === 'true',
  })
}

export async function createPortfolioItemAction(
  _prevState: ActionResult<AdminPortfolioItemRow> | null,
  formData: FormData,
): Promise<ActionResult<AdminPortfolioItemRow>> {
  return runAction('createPortfolioItemAction', async () => {
    await requireAdmin()
    const parsed = parsePortfolioFormData(formData)
    const created = await createAdminPortfolioItem(parsed)
    await invalidatePortfolioCaches([created.brandId])
    return created
  })
}

export async function updatePortfolioItemAction(
  id: string,
  _prevState: ActionResult<AdminPortfolioItemRow> | null,
  formData: FormData,
): Promise<ActionResult<AdminPortfolioItemRow>> {
  return runAction('updatePortfolioItemAction', async () => {
    await requireAdmin()
    const parsed = parsePortfolioFormData(formData)
    const { item, previousBrandId } = await updateAdminPortfolioItem(id, parsed)
    await invalidatePortfolioCaches([item.brandId, previousBrandId])
    return item
  })
}

export async function togglePortfolioPublishedAction(
  id: string,
  isPublished: boolean,
): Promise<ActionResult<{ id: string; brandId: string | null; isPublished: boolean }>> {
  return runAction('togglePortfolioPublishedAction', async () => {
    await requireAdmin()
    const updated = await setPortfolioItemPublished(id, isPublished)
    await invalidatePortfolioCaches([updated.brandId])
    return updated
  })
}

export async function reorderPortfolioItemsAction(orderedIds: string[]): Promise<ActionResult<void>> {
  return runAction('reorderPortfolioItemsAction', async () => {
    await requireAdmin()
    const ids = reorderIdsSchema.parse(orderedIds)
    await reorderAdminPortfolioItems(ids)
    await invalidatePortfolioCaches([])
  })
}

export async function deletePortfolioItemAction(id: string): Promise<ActionResult<{ id: string }>> {
  return runAction('deletePortfolioItemAction', async () => {
    await requireAdmin()
    const deleted = await deleteAdminPortfolioItem(id)
    await invalidatePortfolioCaches([deleted.brandId])
    return { id: deleted.id }
  })
}
