import { describe, expect, it, vi } from 'vitest'

const mockGetSession = vi.fn()
const mockHeaders = vi.fn(async () => new Headers())

vi.mock('next/headers', () => ({
  headers: () => mockHeaders(),
}))

vi.mock('next/navigation', () => ({
  redirect: vi.fn((url: string) => {
    throw new Error(`NEXT_REDIRECT:${url}`)
  }),
}))

vi.mock('@/lib/auth/auth', () => ({
  getAuth: () => ({
    api: {
      getSession: mockGetSession,
    },
  }),
}))

import { requireAdmin, requireAdminOrRedirect, resolveAdminSession } from '@/lib/auth/guard'
import { AppError, UnauthorizedError } from '@/lib/errors'

const futureDate = new Date(Date.now() + 60_000)
const pastDate = new Date(Date.now() - 60_000)

describe('resolveAdminSession', () => {
  it('refuse une session absente', () => {
    expect(resolveAdminSession(null)).toBeNull()
    expect(resolveAdminSession({ user: null, session: null })).toBeNull()
  })

  it('refuse un utilisateur sans rôle admin', () => {
    expect(
      resolveAdminSession({
        user: { id: 'u1', email: 'test@example.com', name: 'Test', role: 'user' },
        session: { id: 's1', expiresAt: futureDate },
      }),
    ).toBeNull()
  })

  it('refuse une session expirée', () => {
    expect(
      resolveAdminSession({
        user: { id: 'u1', email: 'admin@example.com', name: 'Leena', role: 'admin' },
        session: { id: 's1', expiresAt: pastDate },
      }),
    ).toBeNull()
  })

  it('accepte une session valide avec rôle admin', () => {
    const res = resolveAdminSession({
      user: { id: 'u1', email: 'admin@example.com', name: 'Leena', role: 'admin' },
      session: { id: 's1', expiresAt: futureDate },
    })
    expect(res).toEqual({
      user: { id: 'u1', email: 'admin@example.com', name: 'Leena', role: 'admin' },
      sessionId: 's1',
      expiresAt: futureDate,
    })
  })
})

describe('requireAdmin', () => {
  it('lève UnauthorizedError sans session', async () => {
    mockGetSession.mockResolvedValueOnce(null)
    await expect(requireAdmin()).rejects.toBeInstanceOf(UnauthorizedError)
  })

  it('lève AppError FORBIDDEN si le rôle n’est pas admin', async () => {
    mockGetSession.mockResolvedValueOnce({
      user: { id: 'u2', email: 'user@example.com', name: 'User', role: 'user' },
      session: { id: 's2', expiresAt: futureDate },
    })
    await expect(requireAdmin()).rejects.toMatchObject({ code: 'FORBIDDEN' } satisfies Partial<AppError>)
  })

  it('renvoie la session pour un admin valide', async () => {
    mockGetSession.mockResolvedValueOnce({
      user: { id: 'u1', email: 'admin@example.com', name: 'Leena', role: 'admin' },
      session: { id: 's1', expiresAt: futureDate },
    })
    const admin = await requireAdmin()
    expect(admin.user.email).toBe('admin@example.com')
    expect(admin.user.role).toBe('admin')
  })
})

describe('requireAdminOrRedirect', () => {
  it('redirige vers /admin/login sans session', async () => {
    mockGetSession.mockResolvedValueOnce(null)
    await expect(requireAdminOrRedirect()).rejects.toThrow('NEXT_REDIRECT:/admin/login')
  })
})
