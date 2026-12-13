import { describe, expect, it } from 'vitest'
import { formatCompact, formatDateLong, formatInteger, NBSP } from '@/lib/format'

const s = (v: string) => v.replaceAll(NBSP, ' ')

describe('formatInteger', () => {
  it('sépare les milliers par une espace insécable', () => {
    expect(formatInteger(9895)).toBe(`9${NBSP}895`)
    expect(s(formatInteger(2281))).toBe('2 281')
    expect(s(formatInteger(1234567))).toBe('1 234 567')
    expect(formatInteger(0)).toBe('0')
    expect(formatInteger(999)).toBe('999')
  })
  it('gère les valeurs non finies', () => {
    expect(formatInteger(Number.NaN)).toBe('—')
  })
})

describe('formatCompact — valeurs du cahier §2.1', () => {
  it.each([
    [22_300, '22,3 K'],
    [9_895, '9 895'],
    [283_100, '283,1 K'],
    [461_400, '461,4 K'],
    [329_800, '329,8 K'],
    [292_100, '292,1 K'],
  ])('%i → %s', (value, expected) => {
    expect(s(formatCompact(value))).toBe(expected)
  })
})

describe('formatCompact — règles', () => {
  it('affiche le nombre complet sous 10 000', () => {
    expect(s(formatCompact(0))).toBe('0')
    expect(s(formatCompact(9_999))).toBe('9 999')
  })
  it('retire la décimale nulle', () => {
    expect(s(formatCompact(10_000))).toBe('10 K')
    expect(s(formatCompact(22_000))).toBe('22 K')
  })
  it("arrondit toujours à l'inférieur (jamais de surévaluation)", () => {
    expect(s(formatCompact(22_399))).toBe('22,3 K')
    expect(s(formatCompact(22_999))).toBe('22,9 K')
    expect(s(formatCompact(999_999))).toBe('999,9 K')
  })
  it("n'est pas sensible aux erreurs d'arrondi flottant", () => {
    expect(s(formatCompact(23_000))).toBe('23 K')
    expect(s(formatCompact(23_099))).toBe('23 K')
    expect(s(formatCompact(2_300_000))).toBe('2,3 M')
  })
  it('passe aux millions', () => {
    expect(s(formatCompact(1_000_000))).toBe('1 M')
    expect(s(formatCompact(1_250_000))).toBe('1,2 M')
    expect(s(formatCompact(12_345_678))).toBe('12,3 M')
  })
  it('utilise une espace insécable avant l’unité', () => {
    expect(formatCompact(22_300)).toBe(`22,3${NBSP}K`)
  })
})

describe('formatDateLong', () => {
  it('formate en français, fuseau Algérie', () => {
    expect(formatDateLong(new Date('2026-12-13T12:00:00Z'))).toBe('13 décembre 2026')
    // 23h30 UTC le 31 = 00h30 le 1er à Alger (UTC+1)
    expect(formatDateLong('2026-12-31T23:30:00Z')).toBe('1 janvier 2027')
  })
  it('refuse une date invalide', () => {
    expect(formatDateLong('pas une date')).toBe('—')
  })
})
