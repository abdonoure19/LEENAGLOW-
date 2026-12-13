# LeenaGlow — Plan d'implémentation

Chaque phase se termine par : vérification des fichiers modifiés → tests exécutés → corrections → vérification visuelle (navigateur, desktop et mobile) → mise à jour de la documentation → compte rendu (réalisé, fichiers, fonctionnalités opérationnelles, tests réellement exécutés, problèmes restants, phase suivante).

Tout le développement se fait **en local** (base PGlite locale + stockage local, sans Docker). Aucun compte externe, aucun coût et aucun déploiement avant votre accord explicite (Phase 7).

---

## Phase 1 — Fondations — ✅ TERMINÉE le 13/12/2026

> Résultat : tous les critères de validation sont remplis, preuves dans [TEST_REPORT.md](TEST_REPORT.md). Écarts par rapport au plan initial : PGlite au lieu de Docker, Better Auth au lieu d'une authentification maison (Phase 4), Next.js 16 (voir [DECISIONS.md](DECISIONS.md)).

**Objectif** : un projet qui démarre, une base migrée et initialisée, les styles de marque en place.

| | |
|---|---|
| Fonctionnalités | Initialisation git + Next.js/TypeScript (mode strict), ESLint ; base de développement PGlite (`npm run db:dev`) ; schéma Drizzle + première migration ; seed idempotent (10 marques, statistiques, paramètres) ; tokens CSS (palette, typo via `next/font`, mode sombre compatible) ; utilitaires `format.ts`, `slug.ts` ; gestion d'erreurs (`error.tsx`, `not-found.tsx`) ; validation des variables d'environnement au démarrage ; en-têtes de sécurité ; `.env.example`, `.gitignore` |
| Fichiers | `package.json`, `next.config.ts`, `src/lib/db/*`, `drizzle/*`, `scripts/seed.ts`, `src/styles/*`, `src/lib/format.ts`, `src/lib/env.ts`, `README.md` |
| Dépendances | Aucune phase précédente |
| Tests | Vitest : formatage (`22300 → « 22,3 K »`, `9895 → « 9 895 »`, `461400 → « 461,4 K »`), slugs (`Bissane Lab → bissane-lab`, `Glow Me → glow-me`, accents) ; seed exécuté deux fois → toujours 10 marques ; `npm run build` et `npm run lint` sans erreur |
| Validation | `npm run dev` affiche une page de test avec les bonnes polices et couleurs ; la base contient exactement les données du cahier |

## Phase 2 — Site public (sections du one-page, branchées sur la base) — ✅ TERMINÉE le 13/12/2026

> Réalisé : toutes les sections ci-dessous, branchées sur la base (`src/app/(public)/`, `src/components/public/`). Restent pour la Phase 3 : liens « Découvrir la collaboration » et lien marque des cartes (désactivés pour éviter des 404). Résultats : `docs/TEST_REPORT.md`.

**Objectif** : la page d'accueil complète, fidèle au prototype, alimentée par la base.

| | |
|---|---|
| Fonctionnalités | Logo (composant unique, remplaçable par le SVG officiel) ; navigation + menu mobile accessible ; hero (scène multicalque portée du prototype + mockup de téléphone, pills de stats depuis la base, CTA « Envoyer un brief » / « Voir mes vidéos ») ; bandeau spécialités ; **nouvelle section À propos / Leena** ; audience (chiffres + date de mise à jour depuis la base, liens comptes) ; services (4 scènes) ; unboxing épinglé ; spécialités ; portfolio (filtres, rail 9:16, clavier, badge « Visuel provisoire », état vide élégant, lien vers la marque) ; marques (marquee décoratif + liste accessible cliquable) ; méthode ; brief (validation, erreurs accessibles, aperçu, WhatsApp, email, copie) ; FAQ ; contact/footer (copie, navigation secondaire) ; bouton WhatsApp flottant ; animations GSAP avec respect de `prefers-reduced-motion` |
| Fichiers | `src/app/(public)/*`, `src/components/public/*`, `src/components/ui/*`, `src/lib/db/queries/public.ts` |
| Dépendances | Phase 1 |
| Tests | Vitest : génération du message de brief, validation du brief ; intégration : requêtes publiques n'exposent ni marque inactive ni contenu brouillon ; Playwright : chargement de `/`, navigation clavier, menu mobile (ouverture, Échap, focus), filtres portfolio, brief invalide bloqué / brief valide → lien WhatsApp correctement encodé ; axe-core sans violation critique ; captures 1440 / 1280 / 768 / 390 / 360 px en clair et en sombre |
| Validation | Comparaison visuelle côte à côte avec le prototype ; modifier une valeur en base → visible après revalidation |

## Phase 3 — Collaborations ✅ TERMINÉE

> Réalisé : `/collaborations`, `/collaborations/[slug]` (un seul modèle), image de partage par marque, vrai 404 via `src/proxy.ts`, `sitemap.xml`, `robots.txt`, liens depuis l'accueil. Reporté : routes `GET /api/public/*` (D27). Résultats : `docs/TEST_REPORT.md`, captures : `docs/captures/phase-3/`.

**Objectif** : la vue de toutes les marques et la page dynamique de chaque marque.

| | |
|---|---|
| Fonctionnalités | `/collaborations` (grille éditoriale des marques actives, ordre admin) ; `/collaborations/[slug]` (fil d'Ariane, logo ou nom typographique, description, types réalisés, sections par type affichées seulement si non vides, cartes de contenu avec bouton « Voir sur Instagram / TikTok » en nouvel onglet, autres collaborations, CTA « Travailler avec Leena ») ; 404 pour slug inconnu ou marque inactive ; état « Contenus bientôt disponibles » si la marque n'a encore rien de publié ; `generateMetadata` + image OG par marque ; données structurées `BreadcrumbList` ; `sitemap.ts`, `robots.ts` ; routes `GET /api/public/*` |
| Fichiers | `src/app/(public)/collaborations/**`, `src/components/public/ContentCard*`, `src/app/api/public/**`, `src/app/sitemap.ts`, `src/app/robots.ts` |
| Dépendances | Phase 2 (composants partagés) |
| Tests | Intégration : une marque désactivée renvoie 404 ; un contenu brouillon n'apparaît pas ; sections vides absentes. Playwright : parcours accueil → marque → contenu (lien externe correct, `rel="noopener noreferrer"`) → retour ; métadonnées `og:title` propres à chaque marque présentes dans le HTML brut |
| Validation | Les 10 pages existent sans avoir été codées une par une |

## Phase 4 — Authentification et socle du dashboard — ✅ TERMINÉE le 14/12/2026

**Objectif** : un `/admin` inaccessible sans connexion, avec une connexion robuste.

> Préparation détaillée : [PHASE_4_READINESS.md](PHASE_4_READINESS.md). Règles de sécurité obligatoires (le proxy n'est qu'un confort) : [SECURITY_ARCHITECTURE.md](SECURITY_ARCHITECTURE.md).

| | |
|---|---|
| Fonctionnalités | Better Auth (email/mot de passe, inscription désactivée, sessions en base, limitation de débit) + migration de ses tables ; `requireAdmin()` ; `proxy.ts` de redirection ; page de connexion ; déconnexion ; script `npm run admin:create` / réinitialisation ; layout admin (barre latérale desktop, navigation mobile) ; vue d'ensemble (7 indicateurs depuis la base + 4 raccourcis) ; `noindex` |
| Fichiers | `src/lib/auth/*`, `src/proxy.ts` (existe depuis la Phase 3 : y ajouter la protection de `/admin` sans casser le 404 des marques), `src/app/admin/**`, `scripts/create-admin.ts` |
| Dépendances | Phase 1 |
| Tests | Vitest : `requireAdmin` refuse sans session. Playwright : accès anonyme à chaque URL `/admin/*` → redirection ; appel direct d'une action admin sans cookie → refus ; mauvais mot de passe → message générique ; 6ᵉ tentative bloquée ; connexion → déconnexion → retour arrière impossible |
| Validation | Scénario §14.4 complet |

## Phase 5 — Gestion du contenu (statistiques, marques, contenus, médias, paramètres)

**Objectif** : Leena gère tout le site sans toucher au code.

| | |
|---|---|
| Fonctionnalités | **Statistiques** : 5 champs numériques, validation (entiers ≥ 0, plafond raisonnable), confirmation, erreurs, historique des 10 derniers relevés, revalidation du site. **Marques** : liste avec statut et nombre de contenus, création (slug auto modifiable, unicité vérifiée), édition, activation/désactivation, réordonnancement (glisser-déposer + boutons monter/descendre accessibles), suppression guidée (désactiver / détacher / supprimer avec confirmation par saisie du nom), upload du logo avec aperçu. **Contenus** : liste filtrable par marque, type et statut ; création/édition (marque ou « contenu général », titre, description, type, plateforme déduite du type, URL https, miniature, date, catégorie, ordre, brouillon/publié, portfolio général) ; aperçu de la carte ; publier/dépublier en un clic ; réordonnancement ; suppression confirmée (fichier de miniature supprimé). **Médias** : pipeline d'upload sécurisé (taille, signature binaire, sharp → WebP, EXIF supprimé, nom UUID), pilotes local et S3. **Paramètres** : coordonnées, liens sociaux, accroche du hero, changement de mot de passe (invalide les autres sessions). Toutes les mutations : `requireAdmin()` + Zod + `revalidateTag` |
| Fichiers | `src/app/admin/(protected)/**`, `src/components/admin/*`, `src/lib/storage/*`, `src/lib/validation/*`, `src/lib/db/queries/admin.ts` |
| Dépendances | Phases 3 et 4 |
| Tests | Vitest : schémas Zod (valeurs négatives, URL non https, slug invalide), détection d'images (un `.exe` renommé en `.jpg` est refusé, un SVG est refusé). Playwright : **scénarios §14.1, §14.2, §14.3 intégralement** (modifier chaque statistique → visible publiquement → persiste après rechargement ; créer une marque avec logo → visible si active → page accessible → désactivation → 404 ; ajouter plusieurs Reels, un TikTok, un Highlight avec miniatures → publiés → visibles sur la page marque et, si coché, dans le portfolio général → liens externes corrects) ; dashboard utilisable à 390 px |
| Validation | Un utilisateur non technique peut réaliser chaque opération courante en moins d'une minute |

## Phase 6 — Qualité, sécurité, performance, documentation

| | |
|---|---|
| Fonctionnalités | Revue de sécurité (CSP effective, en-têtes, aucun secret dans le bundle client — recherche dans `.next/static`, contrôle d'accès de chaque action) ; performance (Lighthouse mobile sur `/` et une page marque, images `next/image` avec tailles adaptées, lazy loading, JS client limité) ; accessibilité (axe, clavier complet, contrastes vérifiés en clair et sombre) ; responsive sur les 5 formats ; nettoyage ; `README.md` (installation, développement, build, seed, création admin, déploiement, sauvegarde/restauration) ; `docs/TEST_REPORT.md` ; `docs/CONTENT_TODO.md` (liste des éléments à fournir par Leena) |
| Tests | Suite complète Vitest + Playwright ; Lighthouse ; `npm audit` |
| Validation | Tous les critères §14 cochés avec preuve d'exécution |

## Phase 7 — Mise en production (**uniquement après votre accord explicite**)

Création des comptes (hébergement, base, stockage) avec vous ; variables d'environnement ; migration + seed en production ; création du compte de Leena avec elle ; domaine et HTTPS ; vérification des aperçus WhatsApp/Instagram ; test de la sauvegarde et d'une restauration ; recette finale avec Leena.

---

## Ordre et dépendances

```
Phase 1 ──▶ Phase 2 ──▶ Phase 3 ──┐
   │                              ├──▶ Phase 5 ──▶ Phase 6 ──▶ (accord) Phase 7
   └────────▶ Phase 4 ────────────┘
```

## Hypothèses retenues par défaut (modifiables)
1. Français uniquement en v1.
2. Section « Studio 3D » retirée ; loader remplacé par l'animation d'entrée du hero.
3. Les 10 liens de Reels du prototype ne sont **pas** importés tant que Leena ne les a pas confirmés ; s'ils le sont, ils entrent en **brouillon**.
4. Les textes non validés (FAQ, méthode, tags de services, « Créatrice et maman ») sont repris du prototype et listés dans `docs/CONTENT_TODO.md` pour validation avant la mise en ligne.
5. Logo : reconstitution du prototype isolée dans `components/ui/Logo.tsx` jusqu'à réception du SVG officiel.
