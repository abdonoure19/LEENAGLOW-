import { describe, expect, it } from 'vitest'
import { parseEnv } from '@/lib/env'

const base = { DATABASE_URL: 'postgres://u:p@localhost:5433/db' }

describe('parseEnv', () => {
  it('accepte une configuration de développement minimale', () => {
    const env = parseEnv({ ...base, NODE_ENV: 'development' })
    expect(env.DATABASE_MAX_CONNECTIONS).toBe(5)
    expect(env.SITE_URL).toBeUndefined()
  })
  it('retire la barre finale de SITE_URL', () => {
    expect(parseEnv({ ...base, SITE_URL: 'https://leenaglow.com/' }).SITE_URL).toBe('https://leenaglow.com')
  })
  it('exige DATABASE_URL', () => {
    expect(() => parseEnv({})).toThrow(/DATABASE_URL/)
  })
  it('refuse une URL de base non PostgreSQL', () => {
    expect(() => parseEnv({ DATABASE_URL: 'mysql://x' })).toThrow(/postgres/)
  })
  it('exige SITE_URL en production', () => {
    expect(() => parseEnv({ ...base, NODE_ENV: 'production' })).toThrow(/SITE_URL/)
  })
  it("n'affiche jamais la valeur d'une variable dans l'erreur", () => {
    try {
      parseEnv({ DATABASE_URL: 'mysql://secret-password@host', DATABASE_MAX_CONNECTIONS: '999' })
      expect.unreachable()
    } catch (e) {
      expect(String(e)).not.toContain('secret-password')
    }
  })
})
