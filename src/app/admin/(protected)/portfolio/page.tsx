import type { Metadata } from 'next'
import { Suspense } from 'react'
import { requireAdminOrRedirect } from '@/lib/auth/guard'
import { listAdminPortfolio } from '@/lib/db/queries/admin-portfolio'
import { PortfolioList } from './PortfolioList'

export const metadata: Metadata = {
  title: 'Contenus du portfolio',
}

async function PortfolioContent() {
  await requireAdminOrRedirect()
  const { items, brands } = await listAdminPortfolio()
  return <PortfolioList initialItems={items} brands={brands} />
}

export default function AdminPortfolioPage() {
  return (
    <Suspense fallback={<p className="lead">Chargement des contenus…</p>}>
      <PortfolioContent />
    </Suspense>
  )
}
