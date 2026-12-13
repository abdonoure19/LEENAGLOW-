/**
 * Données initiales documentées dans le cahier de conception v2.
 * Ne rien ajouter ici qui ne figure pas dans le cahier (§1.3, §2.1, §2.3).
 * Aucun contenu de portfolio n'est initialisé : les contenus sont ajoutés
 * par Leena depuis le dashboard après validation.
 */

/** §2.3 — les dix marques relevées dans les Stories à la une, dans cet ordre. */
export const INITIAL_BRANDS: readonly { name: string; slug: string }[] = [
  { name: 'Bissane Lab', slug: 'bissane-lab' },
  { name: 'Biova', slug: 'biova' },
  { name: 'Aveelo', slug: 'aveelo' },
  { name: 'VG', slug: 'vg' },
  { name: 'Protelisse', slug: 'protelisse' },
  { name: 'Natlyne', slug: 'natlyne' },
  { name: 'Sugarbear', slug: 'sugarbear' },
  { name: 'Rimene', slug: 'rimene' },
  { name: 'Glow Me', slug: 'glow-me' },
  { name: 'Nara', slug: 'nara' },
]

/** §2.1 — relevé manuel du 13 décembre 2026. */
export const INITIAL_STATISTICS = {
  instagramFollowers: 22_300,
  instagramFollowing: 2_281,
  tiktokFollowers: 9_895,
  tiktokLikes: 283_100,
  mostViewedVideo: 461_400,
  updatedAt: new Date('2026-12-13T12:00:00Z'),
} as const

/** §1.3 et §2.1 — coordonnées publiques et comptes. */
export const INITIAL_SETTINGS = {
  contactEmail: 'linailyane22@gmail.com',
  contactPhone: '+213 674 13 31 75',
  whatsappNumber: '213674133175',
  instagramUrl: 'https://www.instagram.com/leena_ugc_creator/',
  instagramHandle: '@leena_ugc_creator',
  tiktokUrl: 'https://www.tiktok.com/@leenacontentcreator',
  tiktokHandle: '@leenacontentcreator',
  // Textes repris du prototype, à faire valider par Leena (docs/CONTENT_TODO.md).
  heroTagline: "Du contenu beauté honnête qui donne envie d'acheter.",
  availabilityLabel: 'Disponible pour collaborations',
} as const
