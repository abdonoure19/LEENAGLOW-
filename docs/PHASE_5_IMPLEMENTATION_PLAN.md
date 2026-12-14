# Phase 5 — Plan d'implémentation par sous-phases

> Ce plan découpe la Phase 5 en **5 sous-phases séquentielles et vérifiables**.
> Après chaque sous-phase : `npm run check` (`tsc`, `eslint`, Vitest), tests E2E ciblés, vérification sécurité (appels sans session et rôle non-admin) et mise à jour de `docs/TEST_REPORT.md` / `docs/FEATURE_MATRIX.md`.

---

## Sous-phase 5A — Gestion des statistiques (`/admin/statistiques`)

- **Objectifs :** permettre à Leena de modifier les 5 indicateurs sociaux, conserver un historique des 10 derniers relevés, et invalider immédiatement le cache public.
- **Base de données :** aucune migration (`statistics` et `statistics_history` existent dans `0000_init.sql`).
- **Fichiers prévus :**
  - `src/lib/db/queries/admin-stats.ts` (ou section dédiée dans `src/lib/db/queries/admin.ts`) : `getAdminStatistics()`, `updateAdminStatistics(input)` en transaction (`statistics` + `statistics_history`), protégées par `requireAdmin()`.
  - `src/app/admin/(protected)/statistiques/page.tsx`, `actions.ts`, `StatisticsForm.tsx`, `StatisticsForm.module.css`.
  - Activation du lien « Statistiques » dans `AdminShell.tsx` et du raccourci « Modifier les statistiques » dans `OverviewGrid.tsx`.
- **Tests :**
  - Vitest (intégration) : persistance + historique, refus sans session / rôle `user`.
  - Playwright : scénario **§14.1** complet (modification → `/` mis à jour + date actualisée → persiste après rechargement) + appel action sans cookie refusé + axe-core + 390 px.

---

## Sous-phase 5B — Pipeline médias & stockage sécurisé

- **Objectifs :** traiter, valider et stocker de façon sûre les images (logos et miniatures) sans base64 en base, en local (`STORAGE_DRIVER=local`) avec pilote `s3` prêt pour la production.
- **Dépendances (après accord P5-1) :** `sharp`, `file-type`, `@aws-sdk/client-s3`.
- **Base de données :** aucune migration.
- **Fichiers prévus :**
  - `src/lib/env.ts`, `.env.example` : variables `STORAGE_DRIVER` (`local` | `s3`), `UPLOAD_MAX_BYTES`, `UPLOAD_LOCAL_DIR`, `S3_*`.
  - `src/lib/storage/types.ts`, `process-image.ts` (signature binaire `file-type`, refus SVG/exécutables, `sharp` → WebP sans EXIF, redimensionnement selon usage `logo` / `thumbnail` / `photo`), `local.ts`, `s3.ts`, `index.ts`.
  - `src/app/api/admin/upload/route.ts` (`POST` protégé par `requireAdmin()`, `Cache-Control: no-store`, validation multipart + erreur claire).
  - `src/app/api/media/[...path]/route.ts` (`GET` sécurisé anti-traversée de chemin pour le pilote local).
  - `src/components/admin/ImageUpload.tsx` + `ImageUpload.module.css` (aperçu immédiat avant sauvegarde, suppression, états chargement/erreur).
- **Tests :**
  - Vitest : rejet `.exe` renommé `.jpg`, rejet SVG, rejet dépassement taille, conversion WebP réelle sans EXIF, anti-path-traversal, `LocalStorageDriver`.
  - Playwright : upload valide + rejet fichier invalide + `POST /api/admin/upload` sans cookie → 401 et rôle `'user'` → 403.

---

## Sous-phase 5C — Gestion des marques partenaires (`/admin/marques`)

- **Objectifs :** CRUD complet des marques avec slug unique, activation/désactivation, réordonnancement accessible, upload de logo et suppression guidée.
- **Base de données :** aucune migration (sauf si P5-3 demande `cover_url`). Ajout de `invalidateBrandSlugCache()` dans `src/lib/db/queries/brand-slugs.ts`.
- **Fichiers prévus :**
  - `src/lib/validation/schemas.ts` : ajout `reorderIdsSchema`, `deleteBrandModeSchema`.
  - `src/lib/db/queries/admin-brands.ts` : `listAdminBrands()`, `getAdminBrand(id)`, `createAdminBrand()`, `updateAdminBrand()`, `toggleBrandActive()`, `reorderBrands()`, `deleteAdminBrand()` (modes `deactivate` / `detach` / `delete` en transaction, nettoyage ancien logo).
  - `src/app/admin/(protected)/marques/page.tsx`, `nouvelle/page.tsx`, `[id]/page.tsx`, `actions.ts`, composants associés (`BrandList`, `BrandForm`, `DeleteBrandDialog`).
  - Activation de « Marques partenaires » dans `AdminShell.tsx` et « Ajouter une marque » dans `OverviewGrid.tsx`.
- **Tests :**
  - Vitest : schémas, unicité slug, `ON DELETE RESTRICT`, détachement et suppression transactionnels, refus sans session.
  - Playwright : scénario **§14.2** complet (création avec logo → visible sur `/` et `/collaborations/[slug]` → désactivation → 404 réel → réactivation → réordonnancement → suppression guidée) + axe + 390 px.

---

## Sous-phase 5D — Gestion des contenus du portfolio (`/admin/contenus`)

- **Objectifs :** CRUD complet des réalisations (Reels, TikTok, Stories/Highlights, Photos UGC, Unboxing), filtres, aperçu de carte, publication en un clic, visibilité portfolio général, réordonnancement et miniatures.
- **Base de données :** aucune migration.
- **Fichiers prévus :**
  - `src/lib/db/queries/admin-portfolio.ts` : `listAdminPortfolioItems(filters)`, `getAdminPortfolioItem(id)`, `createAdminPortfolioItem()`, `updateAdminPortfolioItem()`, `setPortfolioItemPublished()`, `reorderPortfolioItems()`, `deleteAdminPortfolioItem()` (nettoyage miniature).
  - `src/app/admin/(protected)/contenus/page.tsx`, `nouveau/page.tsx`, `[id]/page.tsx`, `actions.ts`, composants associés (`PortfolioManager`, `PortfolioItemForm`, prévisualisation réutilisant `ContentCard`).
  - Activation de « Collaborations / Contenus » dans `AdminShell.tsx` et « Ajouter une vidéo » dans `OverviewGrid.tsx`.
- **Tests :**
  - Vitest : cohérence type/plateforme/URL, brouillon par défaut, filtres, réordonnancement, refus sans session.
  - Playwright : scénario **§14.3** complet (plusieurs Reels, TikTok, Story/Highlight avec miniatures → publication → visibles sur `/collaborations/[slug]` et portfolio général si coché → liens `_blank` `noopener noreferrer`) + axe + 390 px.

---

## Sous-phase 5E — Paramètres publics, mot de passe et clôture Phase 5

- **Objectifs :** gestion des coordonnées, liens sociaux, accroche hero et changement de mot de passe (révoquant les autres sessions) dans `/admin/parametres` ; vérification complète de non-régression.
- **Base de données :** aucune migration.
- **Fichiers prévus :**
  - `src/lib/validation/schemas.ts` : `changePasswordSchema` (actuel + nouveau ≥ 12 car. + confirmation).
  - `src/lib/db/queries/admin-settings.ts` : `getAdminSettings()`, `updateAdminSettings()` protégées par `requireAdmin()`.
  - `src/app/admin/(protected)/parametres/page.tsx`, `actions.ts`, `SettingsForm.tsx`, `PasswordForm.tsx`.
  - Activation de « Paramètres » dans `AdminShell.tsx`.
- **Tests & Clôture :**
  - Vitest : validation paramètres + mot de passe, `updateSettings` refusé sans session.
  - Playwright : modification coordonnées/hero → visible sur `/` ; changement mot de passe → session maintenue et autre session révoquée ; exécution complète `npm run check`, `npm run test:e2e`, `E2E_DISABLE_ADMIN_PROXY=1`, scan `.next-e2e/static`, `npm audit --omit=dev`.
  - Mise à jour finale de `docs/TEST_REPORT.md`, `docs/FEATURE_MATRIX.md`, `docs/IMPLEMENTATION_PLAN.md`, `docs/DECISIONS.md` et `README.md`.
