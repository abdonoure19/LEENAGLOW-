import type { Metadata } from 'next'
import { Suspense } from 'react'
import { requireAdminOrRedirect } from '@/lib/auth/guard'
import { getAdminSettings } from '@/lib/db/queries/admin-settings'
import styles from './Parametres.module.css'
import { PasswordForm } from './PasswordForm'
import { SettingsForm } from './SettingsForm'

export const metadata: Metadata = {
  title: 'Paramètres',
}

async function ParametresContent() {
  await requireAdminOrRedirect()
  const initialData = await getAdminSettings()

  return (
    <>
      <header className={styles.header}>
        <span className="kick">Configuration</span>
        <h1 className={styles.title}>Paramètres</h1>
        <p className={styles.subtitle}>
          Modifiez vos coordonnées publiques, liens sociaux, textes d’accueil et votre mot de passe administrateur.
        </p>
      </header>
      <SettingsForm initialData={initialData} />
      <PasswordForm />
    </>
  )
}

export default function AdminParametresPage() {
  return (
    <Suspense fallback={<p className="lead">Chargement des paramètres…</p>}>
      <ParametresContent />
    </Suspense>
  )
}
