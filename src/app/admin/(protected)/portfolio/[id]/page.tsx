import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { Suspense } from 'react'
import { z } from 'zod'
import { requireAdminOrRedirect } from '@/lib/auth/guard'
import { getAdminPortfolioItem, listAdminPortfolio } from '@/lib/db/queries/admin-portfolio'
import { PortfolioForm } from '../PortfolioForm'

export const metadata: Metadata = {
  title: 'Modifier un contenu',
}

async function EditPortfolioContent({ params }: { params: Promise<{ id: string }> }) {
  await requireAdminOrRedirect()
  const { id } = await params
  if (!z.uuid().safeParse(id).success) notFound()
  const [item, { brands }] = await Promise.all([getAdminPortfolioItem(id), listAdminPortfolio()])
  if (!item) notFound()
  return <PortfolioForm mode="edit" brands={brands} initialItem={item} />
}

export default function AdminEditPortfolioPage(props: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<p className="lead">Chargement du contenu…</p>}>
      <EditPortfolioContent params={props.params} />
    </Suspense>
  )
}
