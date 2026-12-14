import type { Metadata } from 'next'
import { Suspense } from 'react'
import { requireAdminOrRedirect } from '@/lib/auth/guard'
import { getNextPortfolioDisplayOrder, listAdminPortfolio } from '@/lib/db/queries/admin-portfolio'
import { PortfolioForm } from '../PortfolioForm'

export const metadata: Metadata = {
  title: 'Ajouter un contenu',
}

async function NouveauContenuContent() {
  await requireAdminOrRedirect()
  const [{ brands }, nextOrder] = await Promise.all([listAdminPortfolio(), getNextPortfolioDisplayOrder()])
  return <PortfolioForm mode="create" brands={brands} defaultOrder={nextOrder} />
}

export default function AdminNouveauPortfolioPage() {
  return (
    <Suspense fallback={<p className="lead">Chargement du formulaire…</p>}>
      <NouveauContenuContent />
    </Suspense>
  )
}
