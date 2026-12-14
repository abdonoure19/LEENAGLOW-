import { describe, expect, it } from 'vitest'
import {
  brandInputSchema,
  changePasswordSchema,
  deleteBrandSchema,
  optionalMediaUrlSchema,
  portfolioItemInputSchema,
  reorderIdsSchema,
  settingsInputSchema,
  statisticsInputSchema,
} from '@/lib/validation/schemas'
import { INITIAL_SETTINGS } from '@/lib/db/seed-data'

const errorsOf = (r: { success: boolean; error?: { issues: { path: PropertyKey[] }[] } }) =>
  r.success ? [] : r.error!.issues.map((i) => i.path.join('.'))

describe('statisticsInputSchema', () => {
  const valid = { instagramFollowers: '22300', instagramFollowing: '2281', tiktokFollowers: '9895', tiktokLikes: '283100', mostViewedVideo: '461400' }

  it('accepte les valeurs du formulaire et les convertit en entiers', () => {
    expect(statisticsInputSchema.parse(valid)).toEqual({
      instagramFollowers: 22300, instagramFollowing: 2281, tiktokFollowers: 9895, tiktokLikes: 283100, mostViewedVideo: 461400,
    })
  })
  it('tolère les espaces de milliers', () => {
    expect(statisticsInputSchema.parse({ ...valid, instagramFollowers: '22 300' }).instagramFollowers).toBe(22300)
  })
  it('abonnements facultatifs : vide → null', () => {
    expect(statisticsInputSchema.parse({ ...valid, instagramFollowing: '' }).instagramFollowing).toBeNull()
  })
  it.each([['-1'], ['12.5'], ['abc'], ['3000000000'], ['']])('refuse « %s » pour un champ obligatoire', (bad) => {
    expect(errorsOf(statisticsInputSchema.safeParse({ ...valid, tiktokLikes: bad }))).toContain('tiktokLikes')
  })
})

describe('brandInputSchema', () => {
  const valid = { name: '  Bissane Lab ', slug: 'Bissane-Lab', description: '', category: '', displayOrder: '', isActive: 'on' }

  it('nettoie et normalise', () => {
    expect(brandInputSchema.parse(valid)).toEqual({
      name: 'Bissane Lab', slug: 'bissane-lab', description: null, category: null, displayOrder: 0, isActive: true,
    })
  })
  it('case non cochée → inactive', () => {
    const { isActive, ...rest } = valid
    void isActive
    expect(brandInputSchema.parse(rest).isActive).toBe(false)
  })
  it.each(['', 'a b', '../x', 'a--b'])('refuse le slug « %s »', (slug) => {
    expect(errorsOf(brandInputSchema.safeParse({ ...valid, slug }))).toContain('slug')
  })
  it('refuse un nom vide ou trop long', () => {
    expect(errorsOf(brandInputSchema.safeParse({ ...valid, name: '   ' }))).toContain('name')
    expect(errorsOf(brandInputSchema.safeParse({ ...valid, name: 'x'.repeat(81) }))).toContain('name')
  })
})

describe('portfolioItemInputSchema', () => {
  const reel = {
    brandId: '', title: 'Routine teint', contentType: 'instagram_reel', platform: 'instagram',
    externalUrl: 'https://www.instagram.com/reel/ABC123/', category: 'maquillage', isPublished: 'on', showInGeneralPortfolio: 'on',
  }

  it('accepte un Reel publié général (sans marque)', () => {
    const r = portfolioItemInputSchema.parse(reel)
    expect(r.brandId).toBeNull()
    expect(r.isPublished).toBe(true)
    expect(r.publicationDate).toBeNull()
  })
  it('vérifie la cohérence type / plateforme', () => {
    expect(errorsOf(portfolioItemInputSchema.safeParse({ ...reel, platform: 'tiktok' }))).toContain('platform')
  })
  it('vérifie que le lien correspond à la plateforme', () => {
    expect(errorsOf(portfolioItemInputSchema.safeParse({ ...reel, externalUrl: 'https://evil.example.com/reel/1' }))).toContain('externalUrl')
    expect(errorsOf(portfolioItemInputSchema.safeParse({ ...reel, externalUrl: 'https://instagram.com.evil.io/x' }))).toContain('externalUrl')
  })
  it('refuse les liens non https et les schémas dangereux', () => {
    for (const externalUrl of ['http://www.instagram.com/reel/1', 'javascript:alert(1)', 'data:text/html,x']) {
      expect(errorsOf(portfolioItemInputSchema.safeParse({ ...reel, externalUrl }))).toContain('externalUrl')
    }
  })
  it('exige un lien pour publier (sauf photo UGC)', () => {
    expect(errorsOf(portfolioItemInputSchema.safeParse({ ...reel, externalUrl: '' }))).toContain('externalUrl')
    expect(portfolioItemInputSchema.safeParse({ ...reel, externalUrl: '', isPublished: undefined }).success).toBe(true)
    expect(
      portfolioItemInputSchema.safeParse({ ...reel, contentType: 'ugc_photo', platform: 'other', externalUrl: '' }).success,
    ).toBe(true)
  })
  it('accepte un TikTok sur un lien court vm.tiktok.com', () => {
    expect(
      portfolioItemInputSchema.safeParse({ ...reel, contentType: 'tiktok_video', platform: 'tiktok', externalUrl: 'https://vm.tiktok.com/ZM123/' }).success,
    ).toBe(true)
  })
  it('refuse une marque qui n’est pas un identifiant', () => {
    expect(errorsOf(portfolioItemInputSchema.safeParse({ ...reel, brandId: "1' OR 1=1" }))).toContain('brandId')
  })
  it('valide la date', () => {
    expect(portfolioItemInputSchema.parse({ ...reel, publicationDate: '2026-12-09' }).publicationDate).toBe('2026-12-09')
    expect(errorsOf(portfolioItemInputSchema.safeParse({ ...reel, publicationDate: '2026-02-30' }))).toContain('publicationDate')
  })
  it('refuse un type inconnu', () => {
    expect(errorsOf(portfolioItemInputSchema.safeParse({ ...reel, contentType: 'youtube' }))).toContain('contentType')
  })
})

describe('settingsInputSchema', () => {
  it('accepte les coordonnées initiales du cahier', () => {
    expect(settingsInputSchema.safeParse(INITIAL_SETTINGS).success).toBe(true)
  })
  it('normalise le numéro WhatsApp', () => {
    expect(settingsInputSchema.parse({ ...INITIAL_SETTINGS, whatsappNumber: '+213 674 13 31 75' }).whatsappNumber).toBe('213674133175')
  })
  it('refuse un email invalide et un lien social étranger', () => {
    expect(errorsOf(settingsInputSchema.safeParse({ ...INITIAL_SETTINGS, contactEmail: 'pas-un-email' }))).toContain('contactEmail')
    expect(errorsOf(settingsInputSchema.safeParse({ ...INITIAL_SETTINGS, instagramUrl: 'https://example.com/leena' }))).toContain('instagramUrl')
  })
})

describe('optionalMediaUrlSchema, reorderIdsSchema et deleteBrandSchema', () => {
  it('valide les URLs de médias locales et https, et refuse javascript:/http:', () => {
    expect(optionalMediaUrlSchema.parse('')).toBeNull()
    expect(optionalMediaUrlSchema.parse('/api/media/brands/550e8400-e29b-41d4-a716-446655440000.webp')).toBe(
      '/api/media/brands/550e8400-e29b-41d4-a716-446655440000.webp',
    )
    expect(optionalMediaUrlSchema.safeParse('javascript:alert(1)').success).toBe(false)
    expect(optionalMediaUrlSchema.safeParse('/api/media/../../.env').success).toBe(false)
  })

  it('refuse les doublons dans reorderIdsSchema', () => {
    const id = '550e8400-e29b-41d4-a716-446655440000'
    expect(reorderIdsSchema.safeParse([id, id]).success).toBe(false)
    expect(reorderIdsSchema.safeParse([id]).success).toBe(true)
  })

  it('valide les modes de deleteBrandSchema', () => {
    const id = '550e8400-e29b-41d4-a716-446655440000'
    expect(deleteBrandSchema.safeParse({ id, mode: 'deactivate' }).success).toBe(true)
    expect(deleteBrandSchema.safeParse({ id, mode: 'invalid' }).success).toBe(false)
  })
})

describe('changePasswordSchema', () => {
  const valid = {
    currentPassword: 'CurrentStrongPassword!2026',
    newPassword: 'UpdatedStrongPassword!2026',
    confirmPassword: 'UpdatedStrongPassword!2026',
  }

  it('accepte un changement valide (≥ 12 caractères et confirmation identique)', () => {
    expect(changePasswordSchema.safeParse(valid).success).toBe(true)
  })

  it('refuse un nouveau mot de passe de moins de 12 caractères', () => {
    expect(errorsOf(changePasswordSchema.safeParse({ ...valid, newPassword: 'short', confirmPassword: 'short' }))).toContain(
      'newPassword',
    )
  })

  it('refuse une confirmation différente', () => {
    expect(errorsOf(changePasswordSchema.safeParse({ ...valid, confirmPassword: 'DifferentPassword!2026' }))).toContain(
      'confirmPassword',
    )
  })

  it('refuse un nouveau mot de passe identique à l’actuel', () => {
    expect(
      errorsOf(
        changePasswordSchema.safeParse({
          currentPassword: valid.currentPassword,
          newPassword: valid.currentPassword,
          confirmPassword: valid.currentPassword,
        }),
      ),
    ).toContain('newPassword')
  })
})
