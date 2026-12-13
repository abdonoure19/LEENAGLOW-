/**
 * Textes éditoriaux de la page d'accueil.
 *
 * ⚠️ Règle : aucun tarif, délai, condition commerciale ou information
 * personnelle n'est inventé. Les promesses du prototype non validées par
 * Leena (retouches incluses, délais, langues, « Créatrice et maman »…) ont
 * été retirées ou rendues neutres. Tous ces textes restent à faire valider
 * avant la mise en ligne : voir docs/CONTENT_TODO.md.
 */

export const SPECIALTIES = [
  { name: 'Skincare', detail: 'Sérums, crèmes, routines' },
  { name: 'Maquillage', detail: 'Teint, lèvres, regard' },
  { name: 'Cheveux', detail: 'Soins et routines capillaires' },
  { name: 'Hygiène', detail: 'Soin du corps et du sourire' },
] as const

export const ABOUT = {
  kicker: 'Leena',
  title: 'Une créatrice qui teste avant de parler.',
  body: [
    "Je suis Leena, créatrice de contenu UGC beauté basée en Algérie. Je crée des photos et des vidéos pour les marques skincare, maquillage, cheveux et hygiène, pensées pour leurs réseaux sociaux et leurs publicités.",
    "Ma règle est simple : je n'avance rien que je n'ai pas vérifié moi-même. C'est ce qui rend mes contenus crédibles auprès de ma communauté, et utiles pour votre marque.",
  ],
  motto: 'Only honest reviews.',
  pillars: [
    { title: 'Avis honnêtes', text: 'Chaque produit est utilisé avant le tournage. Le ressenti montré à l’écran est le mien.' },
    { title: 'Public algérien', text: 'Un contenu ancré dans le quotidien des clientes que vous voulez toucher en Algérie.' },
    { title: 'Prêt à publier', text: 'Des formats pensés pour chaque plateforme : vertical 9:16 pour Reels et TikTok, carré ou 4:5 pour le feed.' },
  ],
} as const

export const SERVICES_INTRO =
  'Chaque format est pensé pour sa plateforme : vertical 9:16 pour Reels et TikTok, carré ou 4:5 pour le feed. Les droits d’utilisation, organiques ou publicitaires, se définissent ensemble selon votre besoin.'

export const SERVICES = {
  photo: {
    number: 'i.',
    title: 'Photos UGC',
    text: 'Des photos naturelles et lumineuses : produit en main, dans la routine, en flat lay ou en gros plan texture. Pour le feed, les fiches produit et les publicités.',
    tags: ['Lumière naturelle', 'Produit en situation', 'Feed, story, site'],
  },
  voice: {
    number: 'ii.',
    title: 'Vidéo avec voix off',
    text: 'Je raconte mon expérience du produit : l’accroche, le problème, le résultat. Une voix sincère qui rassure et donne envie d’essayer.',
    tags: ['Récit personnel', 'Accroche dès les premières secondes', 'Format vertical'],
  },
  silent: {
    number: 'iii.',
    title: 'Vidéo sans voix off',
    text: 'Des vidéos esthétiques portées par le texte à l’écran, la musique ou le son ASMR : textures, application, avant / après. Un format très utilisé en publicité.',
    tags: ['Avant / après', 'Texture et application', 'Texte à l’écran'],
  },
  unboxing: {
    number: 'iv.',
    title: 'Unboxing',
    text: 'La découverte du colis, comme vos clientes la vivront : packaging, premières impressions, première application.',
  },
} as const

/** Légendes de démonstration du téléphone « voix off » (illustration, pas une vraie vidéo). */
export const VOICE_CAPTIONS = [
  'Franchement, j’étais sceptique…',
  'Mais regardez cette texture !',
  'Voilà mon avis, sans filtre.',
] as const

export const UNBOXING_STEPS = [
  { title: 'Le colis arrive', text: 'Plan large, ambiance chaleureuse, attente.' },
  { title: 'On ouvre', text: 'Le packaging mis en valeur, détail par détail.' },
  { title: 'La découverte', text: 'Chaque produit sort, textures et couleurs en gros plan.' },
  { title: 'Premières impressions', text: 'Réaction authentique et premier essai.' },
] as const

export const METHOD_STEPS = [
  { title: 'Brief', text: 'Vous m’envoyez le produit visé, vos objectifs et vos messages clés.' },
  { title: 'Réception', text: 'Je reçois le produit et je le teste pour en parler avec sincérité.' },
  { title: 'Création', text: 'Tournage et montage adaptés à la plateforme choisie.' },
  { title: 'Livraison', text: 'Vous recevez les contenus prêts à publier, selon ce qui a été convenu.' },
] as const

/** FAQ (cahier §5.9) : réponses volontairement sans tarif, délai ni condition inventés. */
export const FAQ = [
  {
    q: 'C’est quoi exactement l’UGC ?',
    a: 'Du contenu créé par une vraie utilisatrice, dans un style naturel, que la marque réutilise sur ses réseaux, ses publicités ou son site. Il inspire souvent plus confiance qu’une publicité classique.',
  },
  {
    q: 'Faut-il m’envoyer le produit ?',
    a: 'Oui : je teste chaque produit avant de tourner, c’est la base d’un avis honnête. Les modalités d’envoi sont convenues ensemble une fois le brief validé.',
  },
  {
    q: 'Quels types de contenus proposez-vous ?',
    a: 'Des photos UGC, des vidéos avec voix off, des vidéos sans voix off et des unboxings, en skincare, maquillage, cheveux et hygiène.',
  },
  {
    q: 'Puis-je utiliser les contenus en publicité ?',
    a: 'C’est possible. Les droits d’utilisation, organiques ou publicitaires, sont définis ensemble avant le tournage.',
  },
  {
    q: 'Quel est le délai de livraison ?',
    a: 'Il dépend du nombre et du type de contenus. Indiquez votre date souhaitée dans le brief : le délai est confirmé avec vous avant de commencer.',
  },
] as const
