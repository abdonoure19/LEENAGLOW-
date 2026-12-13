'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useId, useState, type FormEvent } from 'react'
import { LogoMark, LogoWordmark } from '@/components/ui/Logo'
import { authClient } from '@/lib/auth/auth-client'
import styles from './LoginForm.module.css'

const GENERIC_AUTH_ERROR = 'Email ou mot de passe incorrect.'
const RATE_LIMIT_ERROR = 'Trop de tentatives de connexion. Veuillez patienter une minute avant de réessayer.'

export function LoginForm() {
  const router = useRouter()
  const emailId = useId()
  const passwordId = useId()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pending) return
    setError(null)

    const trimmedEmail = email.trim()
    if (!trimmedEmail || !password) {
      setError('Veuillez saisir votre adresse email et votre mot de passe.')
      return
    }

    setPending(true)
    try {
      const result = await authClient.signIn.email({
        email: trimmedEmail,
        password,
      })

      if (result.error) {
        if (result.error.status === 429) {
          setError(RATE_LIMIT_ERROR)
        } else {
          setError(GENERIC_AUTH_ERROR)
        }
        return
      }

      router.push('/admin')
      router.refresh()
    } catch {
      setError('Impossible de vérifier vos identifiants pour le moment.')
    } finally {
      setPending(false)
    }
  }

  return (
    <main id="contenu" tabIndex={-1} className={styles.page}>
      <section className={styles.card} aria-labelledby="login-title">
        <Link href="/" className={styles.brand}>
          <LogoMark size={36} />
          <LogoWordmark />
        </Link>

        <header className={styles.header}>
          <span className="kick">Espace privé</span>
          <h1 id="login-title" className={styles.title}>
            Connexion
          </h1>
          <p className={styles.subtitle}>Accès réservé à l’administratrice du site LeenaGlow.</p>
        </header>

        <form className={styles.form} onSubmit={onSubmit} noValidate>
          {error ? (
            <p className={styles.error} role="alert" aria-live="polite">
              {error}
            </p>
          ) : null}

          <div className={styles.field}>
            <label htmlFor={emailId} className={styles.label}>
              Adresse email
            </label>
            <input
              id={emailId}
              name="email"
              type="email"
              autoComplete="email"
              required
              className={styles.input}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              disabled={pending}
            />
          </div>

          <div className={styles.field}>
            <label htmlFor={passwordId} className={styles.label}>
              Mot de passe
            </label>
            <input
              id={passwordId}
              name="password"
              type="password"
              autoComplete="current-password"
              required
              className={styles.input}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              disabled={pending}
            />
          </div>

          <button type="submit" className={styles.submit} disabled={pending}>
            {pending ? 'Connexion…' : 'Se connecter'}
          </button>
        </form>

        <Link href="/" className={styles.backLink}>
          ← Retour au site public
        </Link>
      </section>
    </main>
  )
}
