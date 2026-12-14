import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { Suspense } from 'react'
import { z } from 'zod'
import { requireAdminOrRedirect } from '@/lib/auth/guard'
import { getAdminBrand } from '@/lib/db/queries/admin-brands'
import { BrandForm } from '../BrandForm'

export const metadata: Metadata = {
  title: 'Modifier une marque',
}

async function EditMarqueContent({ params }: { params: Promise<{ id: string }> }) {
  await requireAdminOrRedirect()
  const { id } = await params
  if (!z.uuid().safeParse(id).success) notFound()
  const brand = await getAdminBrand(id)
  if (!brand) notFound()
  return <BrandForm mode="edit" initialBrand={brand} />
}

export default function AdminEditMarquePage(props: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<p className="lead">Chargement de la marque…</p>}>
      <EditMarqueContent params={props.params} />
    </Suspense>
  )
}
