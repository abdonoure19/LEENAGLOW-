import { Suspense, type ReactNode } from 'react'
import { AdminShell } from '@/components/admin/AdminShell'
import { LogoutButton } from '@/components/admin/LogoutButton'
import { requireAdminOrRedirect } from '@/lib/auth/guard'

async function ProtectedLayoutInner({ children }: { children: ReactNode }) {
  const session = await requireAdminOrRedirect()
  return (
    <AdminShell adminEmail={session.user.email} logoutSlot={<LogoutButton />}>
      {children}
    </AdminShell>
  )
}

export default function ProtectedAdminLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense
      fallback={
        <main id="contenu" tabIndex={-1} className="band wrap">
          <p className="lead">Vérification de la session…</p>
        </main>
      }
    >
      <ProtectedLayoutInner>{children}</ProtectedLayoutInner>
    </Suspense>
  )
}
