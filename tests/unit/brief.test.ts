import { describe, expect, it } from 'vitest'
import {
  buildBriefMessage,
  buildMailtoUrl,
  buildWhatsAppUrl,
  clampQuantity,
  todayInAlgiers,
  validateBrief,
  type BriefInput,
} from '@/lib/brief'

const TODAY = '2026-12-13'

const valid: BriefInput = {
  brand: 'Ma Marque',
  contactName: 'Sarah',
  contentTypes: ['Photos UGC', 'Unboxing'],
  quantity: 3,
  category: 'Skincare',
  platform: 'Instagram + TikTok',
  deliveryDate: '2026-12-20',
  note: 'Sérum vitamine C, ton naturel.',
}

describe('validateBrief', () => {
  it('accepte un brief complet', () => {
    expect(validateBrief(valid, TODAY)).toEqual({})
  })

  it('accepte une date vide (« à définir ») et la date du jour', () => {
    expect(validateBrief({ ...valid, deliveryDate: '' }, TODAY)).toEqual({})
    expect(validateBrief({ ...valid, deliveryDate: TODAY }, TODAY)).toEqual({})
  })

  it('exige le nom de la marque, même rempli d’espaces', () => {
    expect(validateBrief({ ...valid, brand: '   ' }, TODAY)).toEqual({ brand: 'Indiquez le nom de votre marque.' })
  })

  it('exige au moins un type de contenu', () => {
    expect(validateBrief({ ...valid, contentTypes: [] }, TODAY).contentTypes).toBe('Choisissez au moins un type de contenu.')
  })

  it('refuse une date passée ou mal formée', () => {
    expect(validateBrief({ ...valid, deliveryDate: '2026-12-12' }, TODAY).deliveryDate).toBe('Choisissez une date à venir.')
    expect(validateBrief({ ...valid, deliveryDate: '20/12/2026' }, TODAY).deliveryDate).toBe('Date invalide.')
  })

  it('refuse les valeurs hors liste (requête trafiquée)', () => {
    const errors = validateBrief({ ...valid, contentTypes: ['Faux'], category: 'Autre chose', platform: 'Snapchat' }, TODAY)
    expect(Object.keys(errors).sort()).toEqual(['category', 'contentTypes', 'platform'])
  })

  it('borne la quantité et la longueur du message', () => {
    expect(validateBrief({ ...valid, quantity: 0 }, TODAY).quantity).toBeDefined()
    expect(validateBrief({ ...valid, quantity: 31 }, TODAY).quantity).toBeDefined()
    expect(validateBrief({ ...valid, note: 'x'.repeat(1001) }, TODAY).note).toBe('1000 caractères maximum.')
  })

  it('ne renvoie qu’un message par champ', () => {
    const errors = validateBrief({ ...valid, brand: '' }, TODAY)
    expect(typeof errors.brand).toBe('string')
  })
})

describe('buildBriefMessage', () => {
  it('reprend toutes les informations dans le format du prototype', () => {
    expect(buildBriefMessage(valid)).toBe(
      [
        'Bonjour Leena,',
        '',
        'Marque : Ma Marque',
        'Contact : Sarah',
        'Contenus : Photos UGC, Unboxing',
        'Quantité : 3 contenus',
        'Catégorie : Skincare',
        'Plateforme : Instagram + TikTok',
        'Livraison souhaitée : 20 décembre 2026',
        '',
        'Sérum vitamine C, ton naturel.',
      ].join('\n'),
    )
  })

  it('remplace les champs vides par des tirets et accorde au singulier', () => {
    const message = buildBriefMessage({ ...valid, brand: ' ', contactName: '', quantity: 1, deliveryDate: '', note: '  ' })
    expect(message).toContain('Marque : —')
    expect(message).toContain('Contact : —')
    expect(message).toContain('Quantité : 1 contenu\n')
    expect(message).toContain('Livraison souhaitée : à définir')
    expect(message.endsWith('à définir')).toBe(true)
  })
})

describe('liens de contact', () => {
  it('construit un lien WhatsApp encodé, sans caractères parasites dans le numéro', () => {
    const url = buildWhatsAppUrl('+213 674 13 31 75', 'Bonjour & merci ?')
    expect(url).toBe('https://wa.me/213674133175?text=Bonjour%20%26%20merci%20%3F')
    expect(buildWhatsAppUrl('213674133175')).toBe('https://wa.me/213674133175')
  })

  it('construit un mailto avec sujet et corps encodés', () => {
    const url = buildMailtoUrl('leena@example.com', 'Ma Marque', 'Ligne 1\nLigne 2')
    expect(url).toBe('mailto:leena@example.com?subject=Collaboration%20UGC%20%E2%80%93%20Ma%20Marque&body=Ligne%201%0ALigne%202')
    expect(buildMailtoUrl('a@b.c', '', 'x')).toContain('nouvelle%20marque')
  })
})

describe('utilitaires', () => {
  it('borne la quantité entre 1 et 30', () => {
    expect(clampQuantity(0)).toBe(1)
    expect(clampQuantity(31)).toBe(30)
    expect(clampQuantity(2.6)).toBe(3)
    expect(clampQuantity(Number.NaN)).toBe(1)
  })

  it('calcule la date du jour à l’heure d’Alger (UTC+1)', () => {
    expect(todayInAlgiers(new Date('2026-12-13T22:59:00Z'))).toBe('2026-12-13')
    expect(todayInAlgiers(new Date('2026-12-13T23:30:00Z'))).toBe('2026-12-14')
  })
})
