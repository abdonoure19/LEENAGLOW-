'use server'

import { updateTag } from 'next/cache'
import { requireAdmin } from '@/lib/auth/guard'
import { CACHE_TAGS } from '@/lib/cache-tags'
import {
  type AdminBrandRow,
  createAdminBrand,
  deleteAdminBrand,
  reorderAdminBrands,
  toggleAdminBrandActive,
  updateAdminBrand,
} from '@/lib/db/queries/admin-brands'
import { invalidateBrandSlugCache } from '@/lib/db/queries/brand-slugs'
import { type ActionResult, runAction } from '@/lib/errors'
import { brandSaveSchema, deleteBrandSchema, reorderIdsSchema } from '@/lib/validation/schemas'

function invalidateBrandCaches(slugs: string[]) {
  invalidateBrandSlugCache()
  updateTag(CACHE_TAGS.brands)
  updateTag(CACHE_TAGS.portfolio)
  for (const slug of new Set(slugs)) {
    if (slug) updateTag(CACHE_TAGS.brand(slug))
  }
}

function parseBrandFormData(formData: FormData) {
  return brandSaveSchema.parse({
    name: formData.get('name') ?? '',
    slug: formData.get('slug') ?? '',
    logoUrl: formData.get('logoUrl') ?? '',
    description: formData.get('description') ?? '',
    category: formData.get('category') ?? '',
    displayOrder: formData.get('displayOrder') ?? 0,
    isActive: formData.get('isActive') === 'on' || formData.get('isActive') === 'true',
  })
}

export async function createBrandAction(
  _prevState: ActionResult<AdminBrandRow> | null,
  formData: FormData,
): Promise<ActionResult<AdminBrandRow>> {
  return runAction('createBrandAction', async () => {
    await requireAdmin()
    const parsed = parseBrandFormData(formData)
    const created = await createAdminBrand(parsed)
    invalidateBrandCaches([created.slug])
    return created
  })
}

export async function updateBrandAction(
  id: string,
  _prevState: ActionResult<AdminBrandRow> | null,
  formData: FormData,
): Promise<ActionResult<AdminBrandRow>> {
  return runAction('updateBrandAction', async () => {
    await requireAdmin()
    const parsed = parseBrandFormData(formData)
    const { brand, previousSlug } = await updateAdminBrand(id, parsed)
    invalidateBrandCaches([brand.slug, previousSlug])
    return brand
  })
}

export async function toggleBrandActiveAction(
  id: string,
  isActive: boolean,
): Promise<ActionResult<{ id: string; slug: string; isActive: boolean }>> {
  return runAction('toggleBrandActiveAction', async () => {
    await requireAdmin()
    const updated = await toggleAdminBrandActive(id, isActive)
    invalidateBrandCaches([updated.slug])
    return updated
  })
}

export async function reorderBrandsAction(orderedIds: string[]): Promise<ActionResult<void>> {
  return runAction('reorderBrandsAction', async () => {
    await requireAdmin()
    const ids = reorderIdsSchema.parse(orderedIds)
    await reorderAdminBrands(ids)
    invalidateBrandCaches([])
  })
}

export async function deleteBrandAction(input: {
  id: string
  mode: 'deactivate' | 'detach' | 'delete'
  confirmName?: string
}): Promise<ActionResult<{ mode: 'deactivate' | 'detach' | 'delete'; slug: string }>> {
  return runAction('deleteBrandAction', async () => {
    await requireAdmin()
    const parsed = deleteBrandSchema.parse(input)
    const result = await deleteAdminBrand(parsed)
    invalidateBrandCaches([result.slug])
    return result
  })
}
