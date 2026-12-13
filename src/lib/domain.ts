/**
 * Vocabulaire métier partagé : base de données, validation et interface
 * utilisent ces mêmes listes (source unique).
 */

export const CONTENT_TYPES = [
  'instagram_reel',
  'instagram_story',
  'instagram_highlight',
  'tiktok_video',
  'ugc_photo',
  'unboxing',
  'other',
] as const
export type ContentType = (typeof CONTENT_TYPES)[number]

export const CONTENT_TYPE_LABELS: Record<ContentType, string> = {
  instagram_reel: 'Reel Instagram',
  instagram_story: 'Story Instagram',
  instagram_highlight: 'Story à la une Instagram',
  tiktok_video: 'Vidéo TikTok',
  ugc_photo: 'Photo UGC',
  unboxing: 'Unboxing',
  other: 'Autre contenu',
}

export const PLATFORMS = ['instagram', 'tiktok', 'other'] as const
export type Platform = (typeof PLATFORMS)[number]

export const PLATFORM_LABELS: Record<Platform, string> = {
  instagram: 'Instagram',
  tiktok: 'TikTok',
  other: 'Autre',
}

/** Plateforme imposée par certains types de contenu. */
export const PLATFORM_BY_CONTENT_TYPE: Partial<Record<ContentType, Platform>> = {
  instagram_reel: 'instagram',
  instagram_story: 'instagram',
  instagram_highlight: 'instagram',
  tiktok_video: 'tiktok',
}

export const CATEGORIES = ['skincare', 'maquillage', 'cheveux', 'hygiene', 'autre'] as const
export type Category = (typeof CATEGORIES)[number]

export const CATEGORY_LABELS: Record<Category, string> = {
  skincare: 'Skincare',
  maquillage: 'Maquillage',
  cheveux: 'Cheveux',
  hygiene: 'Hygiène',
  autre: 'Autre',
}

/** Hôtes acceptés pour les liens de publication, par plateforme. */
export const PLATFORM_HOSTS: Record<Exclude<Platform, 'other'>, readonly string[]> = {
  instagram: ['instagram.com', 'www.instagram.com'],
  tiktok: ['tiktok.com', 'www.tiktok.com', 'vm.tiktok.com', 'vt.tiktok.com'],
}
