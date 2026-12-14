# Rapport de tests

Seuls les tests réellement exécutés figurent ici, avec leur résultat constaté.

## Phase 1 — Fondations (13/12/2026)

Environnement : Windows 11, Node 26.13.0, npm 11.20.0, base PGlite 0.6.3 (PostgreSQL 17) servie par pglite-socket 0.3.3.

### Vérifications automatisées — `npm run check`

| Étape | Commande | Résultat |
|---|---|---|
| Types | `tsc --noEmit` (mode strict, `noUncheckedIndexedAccess`) | ✅ 0 erreur |
| Lint | `eslint .` (next/core-web-vitals + typescript) | ✅ 0 problème |
| Tests | `vitest run` | ✅ **87 tests, 6 fichiers, tous réussis** |

Détail des 87 tests :

| Fichier | Contenu |
|---|---|
| `tests/unit/format.test.ts` | Valeurs du cahier (22,3 K ; 9 895 ; 283,1 K ; 461,4 K ; 329,8 K ; 292,1 K), arrondi à l'inférieur, absence d'erreur d'arrondi flottant, millions, espace insécable, dates en français (fuseau d'Alger) |
| `tests/unit/slug.test.ts` | Accents, `&`, ligatures, longueur maximale, slugs exacts des 10 marques, rejet de `../admin`, de `a--b`, etc. |
| `tests/unit/env.test.ts` | Variables obligatoires, `SITE_URL` exigée en production, aucune valeur secrète dans les messages d'erreur |
| `tests/unit/validation.test.ts` | Statistiques (négatif, décimal, texte, dépassement, **champ vide**), marques, contenus (cohérence type/plateforme, domaine du lien, `javascript:`, `http:`, lien obligatoire pour publier, date impossible), paramètres |
| `tests/unit/errors.test.ts` | Erreurs applicatives, regroupement Zod par champ, unicité PostgreSQL, suppression bloquée par RESTRICT, masquage des erreurs internes |
| `tests/integration/database.test.ts` | Vraies migrations sur PostgreSQL (PGlite en mémoire) : seed conforme au cahier, aucun contenu inventé, idempotence, statistiques de Leena jamais écrasées, marque supprimée jamais recréée, contraintes (slug unique et bien formé, statistiques ≥ 0, ligne unique, lien https, brouillon par défaut, suppression bloquée d'une marque qui a des contenus, `updated_at` automatique) |

**Problèmes trouvés par les tests puis corrigés :**
1. Un champ de statistique laissé vide était converti en `0` (`Number('') === 0`) : Leena aurait pu effacer son nombre d'abonnés par erreur. Corrigé dans `src/lib/validation/fields.ts` ; un champ vide est désormais signalé « obligatoire ».
2. Le code PostgreSQL d'une suppression bloquée par `ON DELETE RESTRICT` est `23001` (et non `23503`) : il est maintenant reconnu et traduit en message clair.

### Base de données (base PGlite de développement)

| Vérification | Résultat |
|---|---|
| `npm run db:migrate` | ✅ Migration `0000_init` appliquée |
| `npm run db:seed` (1ʳᵉ fois) | ✅ 10 marques, statistiques du 13/12/2026, paramètres |
| `npm run db:seed` (2ᵉ fois) | ✅ Rien créé ni modifié |
| Arrêt puis redémarrage de la base, nouveau seed | ✅ Données conservées (persistance sur disque) |

### Build et serveur de production

| Vérification | Résultat |
|---|---|
| `next build` | ✅ Code de sortie 0. `/` pré-rendue (revalidation 1 h), `/api/health` dynamique |
| Premier essai de build | ❌ puis corrigé : `RangeError: Index out of range` dû au multiplexeur PGlite avec plusieurs connexions simultanées (voir DECISIONS.md, D2) |
| En-têtes HTTP de `/` | ✅ CSP, `X-Frame-Options: DENY`, `nosniff`, `Referrer-Policy`, `Permissions-Policy`, HSTS ; pas de `X-Powered-By` |
| `GET /api/health` | ✅ `200 {"status":"ok","database":"ok"}` |
| Contenu HTML de `/` | ✅ 22,3 K · 9 895 · 283,1 K · 461,4 K · « 13 décembre 2026 » · titre SEO du cahier · `noindex` · `og:image` en URL absolue |
| URL inconnue | ✅ 404 avec page dédiée |
| **Base arrêtée** : `GET /api/health` | ✅ `503 {"status":"degraded","database":"unavailable"}`, aucun détail technique exposé |
| **Base arrêtée** : `GET /` | ✅ 200, dernières valeurs valides servies depuis le cache |
| Base redémarrée | ✅ `/api/health` revient à 200 sans redémarrer l'application |
| Secrets dans le JavaScript client (`.next/static`) | ✅ Aucune occurrence de `postgres://` ni de `DATABASE_URL` |
| `npm audit --omit=dev` | ✅ 0 vulnérabilité |

### Vérification visuelle (navigateur intégré, `next start`)

| Format | Résultat |
|---|---|
| Desktop, thème clair | ✅ DM Serif Display et Manrope chargées, fond `#F4EDE2`, pas de défilement horizontal, console sans erreur |
| Mobile 375 px, thème sombre | ✅ Fond `#132119`, texte `#F4EDE2`, grille des chiffres sur 2 colonnes, pas de défilement horizontal |

### Non testé à ce stade (prévu plus tard)
- Tests Playwright de bout en bout et audit d'accessibilité axe : Phase 2.
- Revalidation du cache après une modification dans le dashboard : Phase 5 (le dashboard n'existe pas encore).
- Comportement avec un PostgreSQL managé (Neon) : Phase 7, après accord pour créer les comptes.

## Phase 2 — Site public (13/12/2026)

### Vérifications automatisées
| Commande | Résultat |
|---|---|
| `npm run typecheck` | ✅ 0 erreur |
| `npm run lint` | ✅ 0 erreur, 0 avertissement |
| `npm test` (Vitest) | ✅ 106/106 tests, 8 fichiers (19 nouveaux : `brief.test.ts`, `public-queries.test.ts`) |
| `npm run test:e2e` (Playwright, Edge) | ✅ 34 réussis, 12 ignorés volontairement (tests réservés au desktop ou au mobile), 0 échec |
| `next build` | ✅ `/` statique, revalidation 1 h, expiration 1 j |
| `npm audit --omit=dev` | ✅ 0 vulnérabilité |
| Recherche de `postgres://`, `DATABASE_URL`, email dans `.next/static` | ✅ aucune occurrence |

Couverture des tests nouveaux :
- **Brief** : marque obligatoire (même remplie d'espaces), au moins un type, date passée ou mal formée refusée, valeurs hors liste refusées, bornes de quantité et de message, format exact du message, encodage des liens WhatsApp et mailto, date du jour à l'heure d'Alger.
- **Requêtes publiques** (base PostgreSQL réelle en mémoire) : marques actives uniquement et dans l'ordre défini ; portfolio limité aux contenus publiés, cochés « général », de marques actives ; un contenu réapparaît quand sa marque est réactivée.
- **Bout en bout** (build de production + base éphémère avec données de test) : chargement sans erreur console, en-têtes de sécurité, chiffres et date issus de la base, marque désactivée absente, ancres internes toutes présentes, lien d'évitement au clavier, portfolio (brouillon et marque désactivée absents, liens `_blank` + `noopener noreferrer`, badge « Visuel provisoire »), filtres par catégorie, brief incomplet bloqué (message, `aria-invalid`, focus, aucun onglet ouvert), brief complet → lien WhatsApp encodé et ouverture, menu mobile (ouverture, `inert`, focus, Échap, retour du focus, fermeture au clic sur un lien), absence de débordement horizontal, axe-core WCAG 2.2 AA sans violation critique ni sérieuse en clair et en sombre, contenu entièrement visible en « mouvement réduit », captures pleine page à 1440 / 1280 / 768 / 390 / 360 px en clair et en sombre (régénérées dans `test-results/` à chaque exécution).

### Problèmes trouvés par les tests et corrigés
- Build en échec avec la base PGlite (« unnamed prepared statement does not exist ») → `fetch_types: false` (D19).
- Débordement horizontal de 14 px (768 px) à 374 px (390 px) : texte pour lecteurs d'écran des cartes du portfolio sorti du rail → carte et rail positionnés.
- Fond du hero en `inset: 0 -50vw` : élargissait la fenêtre mobile à 563 px et masquait le bouton du menu → section pleine largeur + grille intérieure.
- Contraste insuffisant (axe) : texte secondaire sur beige sable et noms défilants des marques → D20.
- Pied de page collé au bord de l'écran sur mobile → marges latérales.
- Grille des marques : case vide colorée en fin de grille ; une seule colonne très haute sur mobile → corrigé.
- Section active du menu figée sur une section précédente → toutes les sections sont observées.

### Vérification visuelle (navigateur intégré + captures Playwright)
Desktop 1440 px clair : hero, à propos, audience, services, unboxing épinglé (boîte qui s'ouvre au scroll), portfolio vide, marques, méthode, brief, FAQ, contact. Mobile 375 px : menu plein écran, aucune barre de défilement horizontale. Captures 1440 sombre et 360 clair relues.

### Non testé à ce stade
- Appareils réels (iOS Safari, Android) et lecteurs d'écran réels (NVDA, VoiceOver) : seulement émulation et axe-core.
- Lighthouse / Core Web Vitals mesurés : prévu en Phase 6.
- Firefox et Safari : Playwright n'a tourné que sur Edge (Chromium).
- Modification d'une valeur en base puis affichage après revalidation : nécessite l'invalidation par étiquette déclenchée par le dashboard (Phase 5) ; d'ici là, le filet de sécurité est la revalidation horaire.

## Phase 3 — Pages de collaboration (14/12/2026)

### Vérifications automatisées
| Commande | Résultat |
|---|---|
| `npm run typecheck` | ✅ 0 erreur |
| `npm run lint` | ✅ 0 erreur, 0 avertissement |
| `npm test` (Vitest) | ✅ 121/121 tests, 9 fichiers (15 nouveaux : `collaborations.test.ts`, 4 dans `public-queries.test.ts`) |
| `npm run test:e2e` (Playwright, Edge) | ✅ 88 réussis, 22 ignorés volontairement (captures faites seulement depuis le projet desktop), 0 échec — dont 64 tests dans `collaborations.spec.ts` (desktop + mobile) |
| `next build` (base de développement) | ✅ `/collaborations` statique ; les 10 pages marque pré-générées ; image de partage dynamique ; `sitemap.xml`, `robots.txt` ; proxy actif |

### Ce qui est couvert
- **Logique** (`src/lib/collaborations.ts`) : regroupement par type dans l'ordre défini, sections vides omises, tous les types couverts ; description de partage (texte saisi tronqué à 160 caractères sur un mot ; sinon texte neutre décrivant uniquement les contenus réels) ; navigation circulaire entre marques ; accords « contenu(s) publié(s) ».
- **Requêtes** (PostgreSQL réel en mémoire) : page marque = contenus publiés, y compris ceux réservés à la marque, jamais les brouillons ; marque inconnue ou désactivée → `null` ; marque sans contenu → liste vide ; résumés = marques actives seulement, nombre de contenus exact, même ordre que l'accueil.
- **Bout en bout** :
  - `/collaborations` : 9 marques actives, Biova absente, compteurs, lien vers chaque page, entrée de menu marquée `aria-current="page"`.
  - Page marque : nom, description, fil d'Ariane, 5 sections dans l'ordre (Reels, Stories et Highlights, TikTok, Photos UGC, Unboxing), brouillons et contenus d'autres marques absents, badge « Visuel provisoire » sans miniature, liens externes `_blank` + `noopener noreferrer`, photo sans lien non cliquable.
  - Marque sans contenu : état vide, aucune section, liens Instagram / TikTok réels.
  - **Statut HTTP 404 réel** (pas seulement `noindex`) pour marque inactive, inconnue, slug mal formé et slug contenant du HTML ; page 404 du site affichée.
  - Marque créée **après** le build : page rendue à la première visite, puis resservie.
  - Cache : pages pré-générées servies avec `s-maxage=3600` et l'en-tête de pré-rendu.
  - Partage : avec les user-agents WhatsApp, facebookexternalhit et Twitterbot, sans JavaScript, le `<head>` contient titre, description, `og:title`, `og:description`, `og:url`, `og:type`, `og:locale`, `og:image` absolue (1200×630), `twitter:card`, URL canonique ; l'image répond 200 `image/png`.
  - Métadonnées propres à chaque page ; données structurées `BreadcrumbList`.
  - `sitemap.xml` (marques actives seulement, pas de `/admin`) et `robots.txt`.
  - Navigation : accueil → toutes les collaborations → marque → marque suivante → fil d'Ariane → accueil ; liens marque depuis la section Marques et le portfolio de l'accueil.
  - axe-core WCAG 2.2 AA sans violation critique ni sérieuse sur les 3 types de page, en clair et en sombre ; contenu entièrement visible en « mouvement réduit » ; aucun débordement horizontal.
  - Accueil (suite Phase 2) toujours verte après les changements de navigation.

### Problèmes trouvés et corrigés
- Une marque inconnue répondait **200** (Cache Components envoie l'en-tête avant `notFound()`) → vérification dans `src/proxy.ts` (D24).
- Cartes trop étroites à 390 px (bouton « Voir sur Instagram » coupé) → rail horizontal sur mobile, comme le portfolio.
- Sections d'un seul contenu très vides sur desktop → titre de section collant à gauche, contenus à droite.
- Halo beige trop lumineux en mode sombre → teinte sauge atténuée.
- Pastille des plateformes redondante avec le sommaire des sections → retirée.

### Captures
`docs/captures/phase-3/` : `/collaborations`, page marque complète (Bissane Lab, données de test) et page marque vide (Glow Me) à 1440, 768 et 390 px, plus la page marque en sombre. Image de partage vérifiée visuellement (« Glow Me »).

### Non testé à ce stade
- Aperçu réel dans WhatsApp / Facebook / LinkedIn : impossible sans URL publique ; vérifié par requêtes avec leurs user-agents.
- Logos de marque et miniatures distantes : aucun fichier fourni ; l'affichage d'images distantes nécessitera `images.remotePatterns` et la CSP `img-src` du stockage choisi (Phase 5).
- Invalidation immédiate après modification (dashboard, Phase 5) : d'ici là, revalidation horaire.
- Appareils réels, Firefox, Safari, lecteurs d'écran réels.

### Clôture de la Phase 3 (14/12/2026)
Relecture complète du diff `9ac00e9..0435e80` (53 fichiers, aucune suppression ; `git fsck` sans erreur ; historique linéaire).

Corrections apportées :
- L'image de partage d'une marque inactive ou inconnue répondait 200 (image générique), contrairement à D23 → renvoie désormais 404 ; test e2e ajouté (chemin réel de l'image, suffixe propre au build).
- Commentaire de documentation de `selectGeneralPortfolio` déplacé au bon endroit ; export inutilisé `resetBrandSlugCache` retiré.

10 pages au build contre 9 marques affichées : le build de **développement** lit la base locale où les 10 marques du seed sont actives ; la base **e2e** désactive Biova exprès, et son build pré-génère bien 9 pages (`prerender-manifest.json` des deux builds comparés).

Captures `docs/captures/phase-3/` : 10 fichiers relus (liste, page complète, page vide ; 1440 / 768 / 390 px ; sombre).

| Commande | Résultat |
|---|---|
| `npm run check` | ✅ tsc 0 erreur, eslint 0 erreur, Vitest 121/121 |
| `npm run test:e2e` | ✅ 88 réussis, 22 ignorés volontairement, 0 échec |

## Phase 4 — Authentification et socle du dashboard (14/12/2026)

### Vérifications automatisées
| Commande | Résultat |
|---|---|
| `npm run check` | ✅ `tsc --noEmit` 0 erreur · `eslint .` 0 erreur, 0 avertissement · Vitest **136/136 tests, 11 fichiers** (15 nouveaux : `guard.test.ts`, `auth.test.ts`, 1 dans `env.test.ts`) |
| `npm run test:e2e` (Playwright, Edge, base éphémère) | ✅ **101 réussis, 25 ignorés volontairement, 0 échec** (Phases 2, 3 et 4) |
| `E2E_DISABLE_ADMIN_PROXY=1 npx playwright test tests/e2e/admin-no-proxy.spec.ts` | ✅ **2/2 réussis** (desktop + mobile) : `/admin` inaccessible et sans fuite de données même sans proxy |
| Recherche de secrets dans `.next-e2e/static` | ✅ Aucune valeur de `BETTER_AUTH_SECRET`, `postgres://`, `DATABASE_URL` ni email de test |
| `npm audit --omit=dev` | ✅ 0 vulnérabilité sur les dépendances de production (4 avis `moderate` préexistants sur `esbuild` via `drizzle-kit` en dev) |

### Couverture Phase 4
- **Unitaires (`guard.test.ts`, `env.test.ts`)** : `resolveAdminSession` et `requireAdmin()` refusent session absente, session expirée et rôle non-admin (`FORBIDDEN`), acceptent `admin` ; `requireAdminOrRedirect()` redirige vers `/admin/login` ; `BETTER_AUTH_SECRET` (≥ 32 car.) exigé en production.
- **Intégration (`auth.test.ts`, PGlite + migrations `0000` & `0001`)** : création d'admin avec mot de passe haché scrypt (jamais en clair), rejet `< 12` caractères et doublons, réinitialisation avec révocation des sessions, inscription publique désactivée (`disableSignUp: true`), `getAdminOverview()` refusée (`UnauthorizedError`) sans session.
- **Bout en bout (`admin.spec.ts`, `admin-no-proxy.spec.ts`)** : redirection anonyme et cookie forgé, refus de `POST /api/auth/sign-up/email`, refus d'un compte sans rôle `admin`, connexion admin + vue d'ensemble §7.4 (7 indicateurs depuis la base + 4 raccourcis) + déconnexion + retour arrière bloqué, en-têtes `noindex` / `no-store`, absence de `/admin` dans `sitemap.xml` et présence dans `robots.txt`, axe-core WCAG 2.2 AA sans violation critique ni sérieuse, message d'erreur générique identique (email inconnu / mauvais mot de passe), blocage HTTP 429 à la 6ᵉ tentative malgré `X-Forwarded-For` falsifiés, et test sans proxy (`E2E_DISABLE_ADMIN_PROXY=1`).

### Captures générées
`test-results/admin-login-1440.png`, `test-results/admin-overview-1440.png`, `test-results/admin-overview-mobile.png`.

## Phase 5A — Gestion des statistiques (14/12/2026)

### Vérifications automatisées
| Commande | Résultat |
|---|---|
| `npm run check` | ✅ `tsc --noEmit` 0 erreur · `eslint .` 0 erreur, 0 avertissement · Vitest **138/138 tests, 12 fichiers** (2 nouveaux dans `admin-stats.test.ts`) |
| `npm run test:e2e` (Playwright, Edge, base éphémère) | ✅ **103 réussis, 27 ignorés volontairement, 0 échec** (Phases 2, 3, 4 et 5A) |

### Couverture Phase 5A
- **Intégration (`admin-stats.test.ts`, PGlite)** : `getAdminStatistics()` et `updateAdminStatistics()` refusées sans session (`UnauthorizedError`) et pour un rôle non-admin (`FORBIDDEN`) ; mise à jour transactionnelle de `statistics` + `statistics_history` avec conservation des 10 derniers relevés uniquement (12 insertions → 10 conservées).
- **Bout en bout (`z-admin-stats.spec.ts`)** : redirection anonyme et non-admin de `/admin/statistiques` vers `/admin/login` ; validation serveur d'une valeur négative (`aria-invalid`, message d'erreur) ; scénario **§14.1** complet (enregistrement des 5 compteurs → confirmation + historique → persistance après rechargement → mise à jour immédiate sur `/` via `updateTag('statistics')`) ; axe-core WCAG 2.2 AA sans violation critique ni sérieuse (dont accessibilité clavier du tableau scrollable) ; aucun débordement horizontal à 412 px.
- **Capture générée :** `test-results/admin-statistiques-mobile.png`.

## Phase 5B — Pipeline médias & stockage sécurisé (14/12/2026)

### Vérifications automatisées
| Commande | Résultat |
|---|---|
| `npm run check` | ✅ `tsc --noEmit` 0 erreur · `eslint .` 0 erreur, 0 avertissement · Vitest **147/147 tests, 14 fichiers** (9 nouveaux : `storage.test.ts`, `storage-local.test.ts`) |
| `npm run test:e2e` (Playwright, Edge, base éphémère) | ✅ **105 réussis, 29 ignorés volontairement, 0 échec** (Phases 2, 3, 4, 5A et 5B) |
| `E2E_DISABLE_ADMIN_PROXY=1 npx playwright test tests/e2e/admin-no-proxy.spec.ts` | ✅ **2/2 réussis** (desktop + mobile) : `/admin` et `POST /api/admin/upload` (401) protégés même sans proxy |
| Recherche de secrets dans `.next-e2e/static` | ✅ Aucune fuite de `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY`, `UPLOAD_LOCAL_DIR`, `postgres://`, `DATABASE_URL` |
| `npm audit --omit=dev` | ✅ 0 vulnérabilité en production (4 avis `moderate` préexistants sur `esbuild` via `drizzle-kit` en dev) |

### Couverture Phase 5B
- **Unitaires (`storage.test.ts`)** : `parseSafeMediaKey` (accepte UUID valides, rejette `..`, `\`, octets nuls, dossiers inconnus) ; `processUploadedImage` avec vrais buffers Sharp + EXIF (ré-encodage WebP réel vérifié par `file-type`, proportions conservées, noms UUID imprévisibles, suppression complète des métadonnées EXIF, rejet d'un `.exe` renommé `.jpg`, rejet SVG, rejet image corrompue, rejet taille > max et dimensions > 10 000 px).
- **Intégration (`storage-local.test.ts`, PGlite + disque temporaire)** : `LocalStorageDriver` (`put`, `get`, `exists`, `delete`, rejet path traversal) ; `deleteMediaIfUnreferenced` refuse la suppression tant que le média est référencé par une marque puis le supprime après détachement.
- **Bout en bout (`z-media-upload.spec.ts`, `admin-no-proxy.spec.ts`)** : `POST /api/admin/upload` refusé sans session (`401`) et avec rôle `'user'` (`403`) ; upload admin réel → `201` WebP sans chemin local exposé ; `GET /api/media/...` → `200` `image/webp` + `nosniff` ; rejet faux `.jpg`, SVG et image corrompue (`400`) ; anti path-traversal et média inexistant (`404`) ; suppression contrôlée (`DELETE /api/admin/upload` → `200` puis `404`).

## Phase 5C — Gestion des marques partenaires (14/12/2026)

### Vérifications automatisées
| Commande | Résultat |
|---|---|
| `npm run check` | ✅ `tsc --noEmit` 0 erreur · `eslint .` 0 erreur, 0 avertissement · Vitest **153/153 tests, 15 fichiers** (6 nouveaux : `admin-brands.test.ts`, `validation.test.ts`) |
| `npm run test:e2e` (Playwright, Edge, base éphémère) | ✅ **107 réussis, 31 ignorés volontairement, 0 échec** (Phases 2, 3, 4, 5A, 5B et 5C) |

### Couverture Phase 5C
- **Unitaires (`validation.test.ts`)** : `optionalMediaUrlSchema`, `reorderIdsSchema` (rejet doublons), `deleteBrandSchema`.
- **Intégration (`admin-brands.test.ts`, PGlite + disque temporaire)** : toutes les fonctions refusées sans session / non-admin ; création, unicité slug, remplacement de logo nettoyant l'ancien fichier s'il n'est plus référencé, réordonnancement transactionnel, `ON DELETE RESTRICT` refusant la suppression directe d'une marque avec contenus (`ConflictError`), détachement guidé en brouillons généraux.
- **Bout en bout (`z-admin-brands.spec.ts`, `admin.spec.ts`)** : accès anonyme et non-admin refusé ; scénario **§14.2** complet (création avec auto-slug + logo réel WebP → visible sur `/collaborations/test-marque-5c` et `sitemap.xml` → désactivation → 404 réel et retrait du sitemap → réordonnancement → dialogue guidé sur Bissane Lab → suppression définitive confirmée par nom) ; axe-core WCAG 2.2 AA sans violation critique ni sérieuse ; aucun débordement horizontal à 412 px.
- **Capture générée :** `test-results/admin-marques-mobile.png`.

## Phase 5D — Gestion des contenus du portfolio (14/12/2026)

### Vérifications automatisées
| Commande | Résultat |
|---|---|
| `npm run check` | ✅ `tsc --noEmit` 0 erreur · `eslint .` 0 erreur, 0 avertissement · Vitest **156/156 tests, 16 fichiers** (3 nouveaux dans `admin-portfolio.test.ts`) |
| `npm run test:e2e` (Playwright, Edge, base éphémère) | ✅ **109 réussis, 33 ignorés volontairement, 0 échec** (Phases 2, 3, 4, 5A, 5B, 5C et 5D) |

### Couverture Phase 5D
- **Intégration (`admin-portfolio.test.ts`, PGlite + disque temporaire)** : toutes les fonctions refusées sans session / non-admin (`UnauthorizedError` / `FORBIDDEN`) ; rejet marque inexistante (`NotFoundError`) ; protection d'un média encore référencé par un autre contenu (suppression bloquée puis effectuée dès que plus aucune référence n'existe) ; publication refusée sans lien sauf `ugc_photo` ; réordonnancement transactionnel.
- **Bout en bout (`z-admin-portfolio.spec.ts`, `admin.spec.ts`)** : accès anonyme et non-admin refusés ; scénario **§14.3** complet (création d'un brouillon avec miniature WebP réelle → invisible publiquement → publication en un clic → visible sur `/collaborations/bissane-lab` et `/` → création d'un TikTok indépendant → modification + dépublication → réordonnancement persisté après rechargement → filtre par recherche → suppression confirmée) ; axe-core WCAG 2.2 AA sans violation critique ni sérieuse ; aucun débordement horizontal à 412 px.
- **Capture générée :** `test-results/admin-portfolio-mobile.png`.

## Phase 5E — Paramètres publics, mot de passe et clôture Phase 5 (14/12/2026)

### Vérifications automatisées
| Commande | Résultat |
|---|---|
| `npm run check` | ✅ `tsc --noEmit` 0 erreur · `eslint .` 0 erreur, 0 avertissement · Vitest **163/163 tests, 17 fichiers** (4 nouveaux dans `validation.test.ts` + 3 dans `admin-settings.test.ts`) |
| `npm run test:e2e` (Playwright, Edge, base éphémère) | ✅ **111 réussis, 35 ignorés volontairement, 0 échec** (Phases 2, 3, 4, 5A, 5B, 5C, 5D et 5E) |
| `E2E_DISABLE_ADMIN_PROXY=1 npx playwright test tests/e2e/admin-no-proxy.spec.ts` | ✅ **2/2 réussis** (desktop + mobile) — `/admin`, `/admin/marques`, `/admin/portfolio`, `/admin/parametres` et `POST /api/admin/upload` protégés sans proxy |
| `npx drizzle-kit check` | ✅ Schéma Drizzle synchronisé avec `./drizzle` (`Everything's fine`) |
| `npm audit --omit=dev` | 4 vulnérabilités modérées uniquement via `esbuild` ≤ 0.24.2 dans `drizzle-kit` (CLI de migration/outillage) ; 0 vulnérabilité critique ou élevée |

### Couverture Phase 5E
- **Unitaire (`validation.test.ts`)** : `changePasswordSchema` (longueur ≥ 12, confirmation identique, différence avec le mot de passe actuel).
- **Intégration (`admin-settings.test.ts`, PGlite)** : `getAdminSettings` / `updateAdminSettings` refusés sans session ou sans rôle `admin` ; persistance des modifications tout en préservant les champs non modifiés ; Better Auth `changePassword` (mot de passe actuel erroné refusé, révocation des autres sessions, ancien mot de passe refusé, nouveau mot de passe accepté, aucun mot de passe en clair en base).
- **Bout en bout (`z-admin-settings.spec.ts`)** : accès anonyme refusé ; modification des paramètres publics sur `/admin/parametres` et prise en compte immédiate sur `/` (`updateTag('settings')`) ; changement de mot de passe, maintien de la session courante, révocation d’une seconde session indépendante et connexion avec le nouveau mot de passe ; axe-core WCAG 2.2 AA sans violation critique ni sérieuse ; aucun débordement horizontal à 412 px.
- **Capture générée :** `test-results/admin-parametres-mobile.png`.
