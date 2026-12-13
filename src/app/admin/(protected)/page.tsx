import type { Metadata } from 'next'
import { Suspense } from 'react'
import { OverviewGrid } from '@/components/admin/OverviewGrid'
import { requireAdminOrRedirect } from '@/lib/auth/guard'
import { getAdminOverview } from '@/lib/db/queries/admin'

export const metadata: Metadata = {
  title: 'Vue d’ensemble',
}

async function OverviewContent() {
  await requireAdminOrRedirect()
  const overview = await getAdminOverview()
  return <OverviewGrid data={overview} />
}

export default function AdminOverviewPage() {
  return (
    <Suspense fallback={<p className="lead">Chargement des indicateurs…</p>}>
      <OverviewContent />
    </Suspense>
  )
}
