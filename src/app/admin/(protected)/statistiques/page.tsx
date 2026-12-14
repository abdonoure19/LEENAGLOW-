import type { Metadata } from 'next'
import { Suspense } from 'react'
import { requireAdminOrRedirect } from '@/lib/auth/guard'
import { getAdminStatistics } from '@/lib/db/queries/admin-stats'
import { StatisticsForm } from './StatisticsForm'

export const metadata: Metadata = {
  title: 'Statistiques',
}

async function StatistiquesContent() {
  await requireAdminOrRedirect()
  const data = await getAdminStatistics()
  return <StatisticsForm initialData={data} />
}

export default function AdminStatistiquesPage() {
  return (
    <Suspense fallback={<p className="lead">Chargement des statistiques…</p>}>
      <StatistiquesContent />
    </Suspense>
  )
}
