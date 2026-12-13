import { describe, expect, it } from 'vitest'
import { INITIAL_BRANDS } from '@/lib/db/seed-data'
import { isValidSlug, slugify } from '@/lib/slug'

describe('slugify', () => {
  it.each([
    ['Bissane Lab', 'bissane-lab'],
    ['Glow Me', 'glow-me'],
    ['VG', 'vg'],
    ['Hygiène & Soin', 'hygiene-et-soin'],
    ['  Crème   Éclat!! ', 'creme-eclat'],
    ['Sœur Beauté', 'soeur-beaute'],
    ['L’Oréal', 'l-oreal'],
    ['---', ''],
  ])('%s → %s', (input, expected) => {
    expect(slugify(input)).toBe(expected)
  })

  it('limite la longueur sans laisser de tiret final', () => {
    const slug = slugify('a'.repeat(79) + ' bcd')
    expect(slug.length).toBeLessThanOrEqual(80)
    expect(slug.endsWith('-')).toBe(false)
  })

  it('produit exactement les slugs des 10 marques initiales', () => {
    for (const brand of INITIAL_BRANDS) expect(slugify(brand.name)).toBe(brand.slug)
  })
})

describe('isValidSlug', () => {
  it('accepte les slugs propres', () => {
    expect(isValidSlug('bissane-lab')).toBe(true)
    expect(isValidSlug('vg')).toBe(true)
  })
  it.each(['', 'Bissane', 'a--b', '-a', 'a-', 'a b', 'é', 'a/b', '../admin'])('refuse « %s »', (v) => {
    expect(isValidSlug(v)).toBe(false)
  })
})
