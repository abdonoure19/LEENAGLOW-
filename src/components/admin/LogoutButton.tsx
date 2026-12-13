'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { authClient } from '@/lib/auth/auth-client'
import styles from './LogoutButton.module.css'

export function LogoutButton() {
  const router = useRouter()
  const [pending, setPending] = useState(false)

  async function onLogout() {
    if (pending) return
    setPending(true)
    try {
      await authClient.signOut()
    } finally {
      router.push('/admin/login')
      router.refresh()
    }
  }

  return (
    <button type="button" className={styles.button} onClick={onLogout} disabled={pending}>
      {pending ? 'Déconnexion…' : 'Déconnexion'}
    </button>
  )
}
