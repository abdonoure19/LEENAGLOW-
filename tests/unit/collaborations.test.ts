import { describe, expect, it } from 'vitest'
import { brandMetaDescription, brandNeighbors, brandPath, contentCountLabel, groupBrandItems } from '@/lib/collaborations'
import type { ContentType } from '@/lib/domain'

const item = (contentType: ContentType, title: string = contentType) => ({ contentType, title })

describe('groupBrandItems', () => {
  it('regroupe par section, dans l’ordre défini, et omet les sections vides', () => {
    const sections = groupBrandItems([
      item('unboxing'),
      item('instagram_reel', 'r1'),
      item('instagram_highlight'),
      item('instagram_story'),
      item('instagram_reel', 'r2'),
      item('ugc_photo'),
    ])
    expect(sections.map((s) => s.id)).toEqual(['reels', 'stories', 'photos', 'unboxing'])
    expect(sections[0]?.items.map((i) => i.title)).toEqual(['r1', 'r2'])
    expect(sections[1]?.items).toHaveLength(2)
    expect(sections.find((s) => s.id === 'photos')?.format).toBe('photo')
  })

  it('renvoie une liste vide sans contenu', () => {
    expect(groupBrandItems([])).toEqual([])
  })

  it('couvre chaque type de contenu du domaine', () => {
    const all: ContentType[] = ['instagram_reel', 'instagram_story', 'instagram_highlight', 'tiktok_video', 'ugc_photo', 'unboxing', 'other']
    const grouped = groupBrandItems(all.map((t) => item(t)))
    expect(grouped.flatMap((s) => s.items)).toHaveLength(all.length)
    expect(grouped.at(-1)?.id).toBe('autres')
  })
})

describe('brandMetaDescription', () => {
  it('utilise la description saisie, nettoyée', () => {
    expect(brandMetaDescription({ name: 'X', description: '  Soins   naturels.\n' }, [])).toBe('Soins naturels.')
  })

  it('tronque à 160 caractères sur un mot, avec une ellipse', () => {
    const long = 'mot '.repeat(80)
    const out = brandMetaDescription({ name: 'X', description: long }, [])
    expect(out.length).toBeLessThanOrEqual(160)
    expect(out.endsWith('mot…')).toBe(true)
  })

  it('sans description ni contenu : texte neutre, rien d’inventé', () => {
    expect(brandMetaDescription({ name: 'Glow Me', description: null }, [])).toBe(
      'Glow Me, marque partenaire de Leena, créatrice UGC beauté en Algérie (LeenaGlow).',
    )
  })

  it('sans description : décrit uniquement les contenus réels', () => {
    const out = brandMetaDescription({ name: 'Nara', description: '' }, [item('instagram_reel'), item('tiktok_video')])
    expect(out).toBe('Collaboration UGC entre LeenaGlow et Nara : 2 contenus publiés (reels instagram, vidéos tiktok).')
    expect(brandMetaDescription({ name: 'Nara', description: null }, [item('ugc_photo')])).toContain('1 contenu publié (')
  })
})

describe('brandNeighbors', () => {
  const list = [{ slug: 'a' }, { slug: 'b' }, { slug: 'c' }]

  it('est circulaire', () => {
    expect(brandNeighbors(list, 'a')).toEqual({ previous: { slug: 'c' }, next: { slug: 'b' } })
    expect(brandNeighbors(list, 'c')).toEqual({ previous: { slug: 'b' }, next: { slug: 'a' } })
  })

  it('aucun voisin si la marque est absente ou seule', () => {
    expect(brandNeighbors(list, 'z')).toEqual({ previous: null, next: null })
    expect(brandNeighbors([{ slug: 'a' }], 'a')).toEqual({ previous: null, next: null })
  })
})

describe('libellés et chemins', () => {
  it('construit le chemin d’une marque', () => {
    expect(brandPath('bissane-lab')).toBe('/collaborations/bissane-lab')
  })

  it('accorde le nombre de contenus', () => {
    expect(contentCountLabel(0)).toBe('Contenus à venir')
    expect(contentCountLabel(1)).toBe('1 contenu publié')
    expect(contentCountLabel(3)).toBe('3 contenus publiés')
  })
})
