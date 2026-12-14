import type { Metadata } from 'next'
import { Suspense } from 'react'
import { requireAdminOrRedirect } from '@/lib/auth/guard'
import { listAdminBrands } from '@/lib/db/queries/admin-brands'
import { BrandList } from './BrandList'

export const metadata: Metadata = {
  title: 'Marques partenaires',
}

async function MarquesContent() {
  await requireAdminOrRedirect()
  const brands = await listAdminBrands()
  return <BrandList initialBrands={brands} />
}

export default function AdminMarquesPage() {
  return (
    <Suspense fallback={<p className="lead">Chargement des marques…</p>}>
      <MarquesContent />
    </Suspense>
  )
}
