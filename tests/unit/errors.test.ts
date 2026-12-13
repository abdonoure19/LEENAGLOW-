import { afterEach, describe, expect, it, vi } from 'vitest'
import { z } from 'zod'
import { GENERIC_ERROR_MESSAGE, NotFoundError, runAction, toActionError } from '@/lib/errors'

afterEach(() => vi.restoreAllMocks())

describe('gestion centralisée des erreurs', () => {
  it('renvoie les données en cas de succès', async () => {
    expect(await runAction('test', async () => 42)).toEqual({ ok: true, data: 42 })
  })

  it('transmet le message public des erreurs applicatives', async () => {
    const r = await runAction('test', async () => {
      throw new NotFoundError('Marque introuvable.')
    })
    expect(r).toEqual({ ok: false, code: 'NOT_FOUND', message: 'Marque introuvable.' })
  })

  it('regroupe les erreurs de validation par champ', () => {
    const parsed = z.object({ name: z.string().min(1, 'Nom obligatoire.') }).safeParse({ name: '' })
    const r = toActionError(parsed.error, 'test')
    expect(r.code).toBe('VALIDATION')
    expect(r.fieldErrors).toEqual({ name: ['Nom obligatoire.'] })
  })

  it('traduit une violation d’unicité PostgreSQL (même enveloppée)', () => {
    const wrapped = Object.assign(new Error('Failed query'), { cause: Object.assign(new Error('duplicate key'), { code: '23505' }) })
    expect(toActionError(wrapped, 'test')).toMatchObject({ code: 'CONFLICT' })
  })

  it("masque les erreurs inattendues et les journalise côté serveur", async () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {})
    const r = await runAction('db', async () => {
      throw new Error('connection to 10.0.0.5 failed: password authentication failed for user admin')
    })
    expect(r).toEqual({ ok: false, code: 'INTERNAL', message: GENERIC_ERROR_MESSAGE })
    expect(JSON.stringify(r)).not.toContain('password')
    expect(spy).toHaveBeenCalledOnce()
  })
})

describe('contraintes de clé étrangère', () => {
  it('traduit une suppression bloquée par RESTRICT en conflit lisible', () => {
    const e = Object.assign(new Error('Failed query'), { cause: Object.assign(new Error('violates RESTRICT'), { code: '23001' }) })
    expect(toActionError(e, 'test')).toEqual({ ok: false, code: 'CONFLICT', message: 'Cet élément est encore lié à d’autres contenus.' })
  })
})
