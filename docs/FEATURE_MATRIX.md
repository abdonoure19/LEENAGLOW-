# LeenaGlow — Matrice des fonctionnalités

**Légende des statuts**
- ✅ **Réutilisable** — présent dans le prototype et conforme ; à porter dans la nouvelle architecture.
- 🟡 **Partiel** — présent visuellement mais incomplet, codé en dur ou non conforme.
- ❌ **Absent** — rien dans le prototype.
- ⚠️ **À valider** — présent mais pose une question de contenu ou de crédibilité.

> « ✅ Phase N » signifie implémenté et testé lors de cette phase. Un statut ✅ seul signifie « la conception visuelle et le comportement existent », jamais « la fonctionnalité est livrée ». Aucune fonctionnalité n'est considérée comme terminée avant d'être implémentée et testée dans l'application.

## 1. Site public — structure et sections

> Mise à jour Phase 2 (13/12/2026) : colonne « Statut » = état réel de l'implémentation. Textes à valider : voir `docs/CONTENT_TODO.md`.

| Fonctionnalité | Exigence du cahier | Prototype existant | Statut | Action |
|---|---|---|---|---|
| Navigation fixe | §4.3, §5.1 : Accueil, À propos, Services, Portfolio, Collaborations, Méthode, FAQ, Contact + « Collaborer » | Services, Unboxing, Portfolio, Marques, Audience, Brief + « Collaborer » | ✅ Phase 2 (« Collaborations » → `/collaborations` en Phase 3) | Reprendre le style ; aligner les liens sur le cahier ; liens absolus (`/#services`) pour fonctionner depuis les pages marque. |
| Menu mobile | §4.3, §5.1 : compact et accessible | Plein écran, ouverture circulaire, Échap, blocage du scroll | ✅ Phase 2 | Porter ; ajouter le piège de focus et le retour du focus. |
| Section active | §5.1 « si pertinent » | Soulignement via calcul au scroll | ✅ Phase 2 | Porter avec `IntersectionObserver`. |
| Hero | §5.2 : accroche, spécialités, « Envoyer un brief », « Voir mes vidéos », téléphone + email, composition avec **téléphone** et produits, indicateurs animés | Tout sauf le téléphone ; CTA « Voir le portfolio » | ✅ Phase 2 | Porter la scène ; ajouter un mockup de téléphone 9:16 ; libellé « Voir mes vidéos » ; chiffres depuis la base. |
| Loader | — | Écran plein 2,4 s | ✅ Phase 2 (supprimé) | Supprimer, remplacer par l'animation d'entrée du hero. |
| Bandeau spécialités | §3.6, §5.4 | Marquee vert | ✅ Phase 2 | Porter. |
| Présentation de Leena (À propos) | §4.1, §4.3, §2.2 ; brief client | **Absente** (3 arguments de confiance seulement) | ✅ Phase 2 | Créer la section : positionnement, « Only honest reviews », spécialités ; portrait si fourni, sinon composition typographique. |
| Bandeau audience | §5.3 : IG, TikTok, likes, meilleure vidéo, liens, date de mise à jour | 4 chiffres en dur + date en dur | ✅ Phase 2 | Rendre depuis `statistics` ; date issue de `updated_at`. |
| Compteurs animés | §5.3, §7.5 : valeur finale = valeur en base, pas de copie | Objet `STATS` en dur dans le JS | ✅ Phase 2 | La valeur finale est rendue par le serveur dans le HTML ; l'animation la lit depuis le DOM. |
| Services (4) | §5.4 : composition différenciée | 4 scènes distinctes | ✅ Phase 2 | Porter ; faire valider les tags (« Script inclus », « Sous-titres », langues). |
| Unboxing — scène spéciale | §3.5 | Boîte animée épinglée au scroll | ✅ Phase 2 | Porter (GSAP via npm). |
| Spécialités (4) | §5.4 | Grille Skincare / Maquillage / Cheveux / Hygiène | ✅ Phase 2 | Porter. |
| Studio 3D | Non demandé | Carrousel de produits illustratifs | ➖ Retiré (décision client) | Proposition : retirer en v1 (décision client). |
| Portfolio général | §5.5 : filtrable par catégorie, 9:16, miniatures, clavier, lien original, lien vers la marque | Filtres, rail 9:16, clavier, liens IG ; données en dur | ✅ Phase 2, lien marque ✅ Phase 3 | Rendre depuis `portfolio_items` (publiés + `show_in_general_portfolio`) ; ajouter le lien marque ; retirer les faux éléments d'interface Instagram. |
| Placeholders identifiés | §3.5, §13.8 | Note discrète en bas | ✅ Phase 2 | Badge visible « Visuel provisoire » sur chaque carte sans miniature. |
| Section partenaires | §5.6 : marques actives, logo si dispo, nom exact, description, « Découvrir la collaboration », ordre admin, pause au survol | Marquee texte de 10 noms en dur, sans lien | ✅ Phase 2, liens vers les pages marque ✅ Phase 3 | Garder le marquee (décoratif) + ajouter une grille/liste accessible et cliquable vers chaque page. |
| Vue « Collaborations » | §4.3 : vue de toutes les marques actives | Absente | ✅ Phase 3 | Page `/collaborations` : grille des marques actives, nombre de contenus, état vide. |
| Méthode (4 étapes) | §5.7 | 4 étapes + ligne animée | ✅ Phase 2 | Porter ; valider « une série de retouches incluse ». |
| Générateur de brief | §5.8 : 7 champs, validation, aperçu, retour clair, WhatsApp + email | Tous les champs, aperçu live, WhatsApp, email, copie, brouillon local ; **aucune validation** | ✅ Phase 2 | Porter ; ajouter validation (marque et au moins un type obligatoires, date ≥ aujourd'hui), messages d'erreur accessibles, confirmation. |
| FAQ (5) | §5.9 : accordéon, réponses validées | 5 questions | ✅ Phase 2 | Porter ; faire valider chaque réponse. |
| Contact + footer | §5.10 : tél, WhatsApp, email, IG, TikTok, copie, liens sociaux, navigation secondaire | Tout sauf la navigation secondaire | ✅ Phase 2 | Porter ; ajouter la navigation secondaire ; coordonnées depuis `settings`. |
| Bouton WhatsApp flottant | §5.10 | Présent | ✅ Phase 2 | Porter ; vérifier le recouvrement sur mobile. |
| Mode sombre | §3.7 | Présent via `light-dark()` | ✅ Phase 2 | Réécrire avec des variables compatibles ; tester chaque section. |
| `prefers-reduced-motion` | §3.6, §11.2 | Présent | ✅ Phase 2 | Conserver le principe. |

## 2. Pages de collaboration

| Fonctionnalité | Exigence du cahier | Prototype existant | Statut | Action |
|---|---|---|---|---|
| Route dynamique `/collaborations/<slug>` | §6.1 : un seul modèle | — | ✅ Phase 3 | Route Next.js `[slug]` rendue côté serveur. |
| Fil d'Ariane | §6.2 | — | ✅ Phase 3 | Composant + données structurées `BreadcrumbList`. |
| Logo + nom + description | §6.2 | — | ✅ Phase 3 (logo affiché dès qu'il est fourni) | Logo si fourni, sinon nom en typo (jamais de faux logo). |
| Sections par type (Reels, TikTok, Stories/Highlights, Photos, Unboxing, Autres) | §6.2 : seulement les types non vides | — | ✅ Phase 3 | Regroupement par `content_type`, sections vides masquées. |
| Carte de contenu | §6.3 : miniature, titre, description, type, plateforme, date, bouton « Voir sur… » | — | ✅ Phase 3 | Composant partagé avec le portfolio. |
| Contenus non intégrables | §6.3, §7.8 : miniature + lien nouvel onglet | — | ✅ Phase 3 | Jamais de lecteur simulé ; `target="_blank" rel="noopener noreferrer"`. |
| Uniquement marque active + contenus publiés | §6, §9 | — | ✅ Phase 3 | Filtre côté serveur ; vrai statut 404 si marque inactive ou inconnue (D24). |
| Autres collaborations + retour | §6.2, §6.4 | — | ✅ Phase 3 | Bloc « Autres collaborations ». |
| CTA « Travailler avec Leena » | §6.2 | — | ✅ Phase 3 | Lien vers `/#brief`. |
| SEO et Open Graph par marque | §6.4, §11.1 | — | ✅ Phase 3 | `generateMetadata` par slug ; image OG générée. |

## 3. Dashboard `/admin`

| Fonctionnalité | Exigence du cahier | Prototype existant | Statut | Action |
|---|---|---|---|---|
| Page de connexion | §7.2 | — | ✅ Phase 4 | `/admin/login`, sans lien d'inscription. |
| Mot de passe haché | §7.2 | — | ✅ Phase 4 | Better Auth (scrypt). |
| Session sécurisée + déconnexion | §7.2 | — | ✅ Phase 4 | Better Auth : session en base, cookie `HttpOnly`, `Secure` (prod HTTPS), `SameSite=Lax`, expiration 7 j / renouvellement 24 h. |
| Protection serveur de chaque opération | §7.2, §14.4 | — | ✅ Phase 4 | `requireAdmin()` dans layout, page, couche `admin.ts` ; `proxy.ts` en confort uniquement. |
| Limitation des tentatives de connexion | Bonne pratique | — | ✅ Phase 4 | 5 tentatives/min/IP persistées en base (`rate_limit`), sans confiance aux en-têtes falsifiables. |
| Création du premier admin | §7.2 : procédure sécurisée documentée | — | ✅ Phase 4 | Scripts CLI `npm run admin:create` et `npm run admin:reset-password` (saisie masquée, ≥ 12 car.). |
| Navigation du dashboard | §7.3 : 7 entrées | — | ✅ Phase 4 | Barre latérale desktop, tiroir mobile accessible (`AdminShell`). |
| Vue d'ensemble | §7.4 : 7 indicateurs + 4 raccourcis | — | ✅ Phase 4 | Requêtes `getAdminOverview()` protégées par `requireAdmin()`. |
| Statistiques | §7.5 : 5 champs, validation, confirmation, erreurs, historique simple | — | ✅ Phase 5A | Formulaire `/admin/statistiques`, transaction `statistics` + `statistics_history` (10 derniers relevés), `updateTag('statistics')`. |
| Marques — CRUD | §7.6 | — | ✅ Phase 5C | Liste, création, édition, activation, réordonnancement (Monter/Descendre + D&D), suppression guidée (désactiver / détacher / supprimer avec saisie du nom). |
| Slug unique | §7.6 | — | ✅ Phase 5C | Généré via `slugify()`, modifiable, contrainte unique DB, invalidation immédiate. |
| Logo de marque | §7.6, §7.9 | — | ✅ Phase 5C | `ImageUpload` (`kind="logo"`), nettoyage de l'ancien fichier si non référencé. |
| Contenus — CRUD | §7.7 | — | ✅ Phase 5D | Liste `/admin/portfolio` filtrable par marque, type, statut et recherche ; création, édition, publication en un clic, réordonnancement, suppression confirmée. |
| Contenu général sans marque | §7.7 | — | ✅ Phase 5D | `brand_id` nullable, choix « Contenu indépendant (portfolio général) ». |
| Case « portfolio général » | §7.7 | — | ✅ Phase 5D | Booléen `show_in_general_portfolio`. |
| Prévisualisation | §7.7 | — | ✅ Phase 5D | Aperçu en direct de la `ContentCard` dans le formulaire. |
| Uploads sécurisés | §7.9 : MIME réel, extension, taille, nom sûr, refus exécutables, optimisation, aperçu | — | ✅ Phase 5B | `file-type` + `sharp` (WebP sans EXIF, UUID), pilotes `local` (`/api/media/[...path]`) et `s3`, `POST/DELETE /api/admin/upload`, `ImageUpload`. |
| Aperçu du site | §7.3 | — | ✅ Phase 4 | Lien vers le site public (`/`) dans un nouvel onglet depuis `AdminShell`. |
| Paramètres | §7.3, §8.5 : coordonnées, liens sociaux, texte hero | — | ✅ Phase 5E | `/admin/parametres` : édition des 9 champs de `settings` (`SettingsForm`, `updateTag('settings')`) et changement de mot de passe (`PasswordForm`, `changePasswordSchema`, révocation des autres sessions). |

## 4. Données, API, sécurité, qualité

| Fonctionnalité | Exigence du cahier | Prototype existant | Statut | Action |
|---|---|---|---|---|
| Base persistante | §8, §10.4 | — | ✅ Phase 1 | PostgreSQL : schéma, migration, contraintes testés. |
| Initialisation des 10 marques sans doublon | §7.6 | Liste en dur | ✅ Phase 1 | Seed idempotent, testé. |
| Statistiques initiales | §2.1 | Valeurs en dur | ✅ Phase 1 | Seed : 22 300 / 2 281 / 9 895 / 283 100 / 461 400, date 13/12/2026. |
| API publique | §9 : uniquement actif + publié | — | 🟡 Phase 3 | Lecture serveur directe (filtres testés) ; routes `GET /api/public/*` reportées tant qu'aucun client n'en a besoin (D27). |
| API admin protégée | §9 | — | ❌ | Server Actions authentifiées (+ protection CSRF native de Next.js). |
| Revalidation après modification | §9 | — | ❌ | `revalidateTag` après chaque mutation. |
| Dernières valeurs valides si échec | §9 | — | ✅ Phase 1 | Cache Components : vérifié base arrêtée. |
| États chargement / vide / erreur | §9, §14.5 | — | ❌ | `loading.tsx`, `error.tsx`, composants d'état vide. |
| Formatage « 22,3 K » | §7.5 | Fonction `fmt` | ✅ Phase 1 | `src/lib/format.ts`, testé. |
| Échappement des données | Sécurité | `innerHTML` | 🟡 | Rendu React (échappement automatique). |
| En-têtes de sécurité | Sécurité | — | ✅ Phase 1 | CSP, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`, HSTS ; vérifiés. |
| SEO global | §11.1 : titre et description de référence | Titre et description différents | ✅ Phase 1 | Titre et description du cahier dans le layout. |
| Image de partage | §11.1 | `og-image.png` | 🟡 | Réutiliser en v1 ; URL absolue. |
| Sitemap / robots | Bonne pratique | — | ✅ Phase 3 | `sitemap.xml` (marques actives seulement) et `robots.txt` (`/admin`, `/api/` exclus). |
| Accessibilité | §11.2 | Bonne base | 🟡 | Audit axe + navigation clavier complète. |
| Responsive (5 formats) | §11.3 | Bonne base | 🟡 | Tests Playwright à 1440, 1280, 768, 390, 360 px. |
| Tests | §14.5 : réellement exécutés | — | ❌ | Vitest (unitaires), Playwright (scénarios §14). |
| README + déploiement | §16.10 | — | ❌ | README, `.env.example`, guide de déploiement et de sauvegarde. |
