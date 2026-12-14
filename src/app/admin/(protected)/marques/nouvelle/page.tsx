import type { Metadata } from 'next'
import { Suspense } from 'react'
import { requireAdminOrRedirect } from '@/lib/auth/guard'
import { getNextBrandDisplayOrder } from '@/lib/db/queries/admin-brands'
import { BrandForm } from '../BrandForm'

export const metadata: Metadata = {
  title: 'Ajouter une marque',
}

async function NouvelleMarqueContent() {
  await requireAdminOrRedirect()
  const nextOrder = await getNextBrandDisplayOrder()
  return <BrandForm mode="create" defaultOrder={nextOrder} />
}

export default function AdminNouvelleMarquePage() {
  return (
    <Suspense fallback={<p className="lead">Chargement du formulaire…</p>}>
      <NouvelleMarqueContent />
    </Suspense>
  )
}
