# Phase 5 — Audit de préparation (Dashboard CRUD & Médias)

> Document préparatoire rédigé le 14/12/2026 après clôture de la Phase 4 (`a919bc0`). **Aucun CRUD n'est codé à ce stade.**
> Références : `LeenaGlow_Cahier_de_Conception_Complet_v2.md` (§7.5–§7.9, §8, §9, §14.1–§14.3), `docs/TECHNICAL_ARCHITECTURE.md`, `docs/SECURITY_ARCHITECTURE.md`, `docs/DECISIONS.md`.

---

## 1. État de référence vérifié

- **Git :** branche `main`, `HEAD` sur `a919bc0` (*« Phase 4 : authentification Better Auth et socle du dashboard »*), working tree propre, aucun remote configuré.
- **Authentification & garde :** Better Auth 1.7.30 en place (`src/lib/auth/`), `requireAdmin()` / `requireAdminOrRedirect()` vérifient session en base + rôle `admin`, `src/proxy.ts` redirige `/admin/*` par confort sans constituer la frontière de sécurité.
- **Tests existants :** 136/136 Vitest (`npm run check`), 101 E2E Playwright verts + 2/2 E2E sans proxy (`E2E_DISABLE_ADMIN_PROXY=1`).

---

## 2. Inventaire : existant vs manquant

| Domaine | Déjà présent dans le dépôt | Manquant pour la Phase 5 |
|---|---|---|
| **Schéma DB** (`src/lib/db/schema.ts`, `drizzle/0000_init.sql`) | `statistics` (singleton `id = 1`), `statistics_history`, `brands`, `portfolio_items` (`brand_id` nullable, `ON DELETE RESTRICT`), `settings` (singleton `id = 1`) | Aucune table manquante pour le cœur du CRUD. Optionnel : `brands.cover_url` si image de couverture dédiée souhaitée (voir §7, décision P5-3). |
| **Validation Zod** (`src/lib/validation/`) | `statisticsInputSchema`, `brandInputSchema`, `portfolioItemInputSchema`, `settingsInputSchema`, `slugField`, `fields.ts` | Schémas de réordonnancement (liste d'UUID), mode de suppression guidée d'une marque (`deactivate` / `detach` / `delete` + confirmation par nom), changement de mot de passe, validation d'upload (taille, type MIME binaire, dimensions). |
| **Cache & étiquettes** (`src/lib/cache-tags.ts`, `public.ts`) | `CACHE_TAGS` (`statistics`, `brands`, `brand(slug)`, `portfolio`, `settings`) déjà posés sur toutes les lectures publiques `'use cache'` | Appel à `updateTag(...)` dans les Server Actions après chaque mutation + fonction d'invalidation du cache mémoire `brand-slugs.ts` (TTL 60 s). |
| **Requêtes admin** (`src/lib/db/queries/admin.ts`) | `getAdminOverview()` protégée par `requireAdmin()` | Fonctions de lecture et d'écriture pour Statistiques (+ historique), Marques (CRUD + ordre + suppression guidée), Contenus (CRUD + filtres + ordre + publication), Paramètres. |
| **Stockage médias** | Aucun module (`STORAGE_DRIVER`, `S3_*`, `UPLOAD_MAX_BYTES` commentés dans `.env.example`) | Module `src/lib/storage/` (`StorageDriver`, pilote `local` + route `/api/media/[...path]`, pilote `s3`), pipeline `sharp` + `file-type`, upload sécurisé, suppression d'ancien fichier. |
| **Interface `/admin`** (`src/components/admin/`, `src/app/admin/`) | `AdminShell` (7 entrées §7.3), `OverviewGrid` (7 indicateurs §7.4 + 4 raccourcis), `LogoutButton` | Pages `/admin/statistiques`, `/admin/marques` (+ nouvelle / `[id]`), `/admin/contenus` (+ nouveau / `[id]`), `/admin/parametres`, composants réutilisables (upload avec aperçu, confirmation destructive, réordonnancement accessible), activation des liens dans `AdminShell` et `OverviewGrid`. |

---

## 3. Correspondance cahier des charges ↔ implémentation prévue

| Exigence cahier | Périmètre Phase 5 |
|---|---|
| **§7.5 Statistiques** | 5 champs numériques (`instagramFollowers`, `instagramFollowing` facultatif, `tiktokFollowers`, `tiktokLikes`, `mostViewedVideo`), validation entiers ≥ 0, enregistrement en transaction (`statistics` + `statistics_history`), affichage des 10 derniers relevés, `updateTag(CACHE_TAGS.statistics)`, confirmation claire. |
| **§7.6 Marques partenaires** | Liste avec statut + compteur de contenus associés ; création (slug auto via `slugify()` modifiable, unicité vérifiée) ; édition ; activation/désactivation ; réordonnancement (boutons Monter/Descendre accessibles au clavier + glisser-déposer progressif) ; suppression guidée : si contenus liés > 0, bilan explicite et choix (désactiver / détacher en brouillon général / supprimer avec saisie du nom de la marque) ; upload du logo avec aperçu. |
| **§7.7 & §7.8 Contenus** | Liste filtrable par marque, type et statut ; création/édition (`brandId` nullable pour contenu général, titre, description, `contentType`, `platform` déduite si imposée, `externalUrl` https, `thumbnailUrl`, `publicationDate`, `category`, `displayOrder`, `isPublished` brouillon par défaut, `showInGeneralPortfolio`) ; aperçu de la carte (`ContentCard`) ; publier/dépublier en un clic ; réordonnancement ; suppression confirmée (suppression de la miniature associée). |
| **§7.9 Médias** | Upload serveur pour logos et miniatures (et photos UGC) : limite `UPLOAD_MAX_BYTES` (5 Mo défaut), détection par signature binaire (`file-type`), liste blanche JPEG/PNG/WebP/AVIF (refus SVG, exécutables, faux `.jpg`), ré-encodage `sharp` vers WebP optimisé (logo 600 px, miniature/photo max 1080×1920 / 1600 px), suppression des métadonnées EXIF, nom UUID, aperçu avant sauvegarde, suppression de l'ancien fichier au remplacement. |
| **§7.3 & §8.5 Paramètres** | Édition des coordonnées (`contactEmail`, `contactPhone`, `whatsappNumber`), liens/handles sociaux (`instagramUrl`, `instagramHandle`, `tiktokUrl`, `tiktokHandle`), `heroTagline`, `availabilityLabel` ; changement de mot de passe (mot de passe actuel + nouveau ≥ 12 car., via Better Auth `changePassword` avec `revokeOtherSessions: true`). |

---

## 4. Stratégie de stockage des médias (sans dépense ni compte externe)

1. **Aucun base64 en base :** seules des URLs (`/api/media/<dossier>/<uuid>.webp` en local, ou URL publique S3/R2 en production) sont enregistrées en base.
2. **Pilote `local` (développement et E2E) :**
   - Dossier `./.uploads` (ou `UPLOAD_LOCAL_DIR`, ex. `./.uploads-e2e` en test E2E) ignoré par Git.
   - Route dédiée `GET /api/media/[...path]` : vérifie le format strict `<brands|thumbnails>/<uuid>.webp` (zéro traversée de répertoire), lit depuis le disque local, renvoie `Content-Type: image/webp`, `X-Content-Type-Options: nosniff`, `Cache-Control: public, max-age=31536000, immutable`.
3. **Pilote `s3` (compatible Cloudflare R2 / S3) :**
   - Implémenté derrière l'interface `StorageDriver` (`put`, `delete`, `publicUrl`) avec `@aws-sdk/client-s3` sans créer aucun compte ni engager aucune dépense. Activé uniquement si `STORAGE_DRIVER=s3` et variables `S3_*` renseignées.
4. **CSP et `next/image` :**
   - En pilote `local`, les URLs `/api/media/...` sont sur `'self'` (aucun changement CSP requis).
   - Lorsque `S3_PUBLIC_BASE_URL` est configuré, son origine est ajoutée à `img-src` dans `next.config.ts` et à `images.remotePatterns`.

---

## 5. Analyse de sécurité et risques de régression

| Risque | Impact | Parade prévue |
|---|---|---|
| Server Action ou route d'upload appelée sans session / sans rôle `admin` | Mutation anonyme ou upload malveillant | `await requireAdmin()` en première ligne de **chaque** Server Action, route `/api/admin/*` et fonction de `admin.ts` ; test systématique sans cookie et avec rôle `'user'`. |
| Fichier exécutable ou SVG piégé (XSS) renommé en `.jpg`/`.png` | Exécution de script ou corruption | Lecture des octets magiques par `file-type` + ré-encodage obligatoire par `sharp` (un fichier non-image est rejeté avant toute écriture). |
| Suppression accidentelle d'une marque avec contenus | Perte de publications | Contrainte `ON DELETE RESTRICT` déjà en base + parcours guidé à 3 options + confirmation par saisie exacte du nom pour la suppression définitive. |
| Cache public obsolète après mutation | Chiffres ou marques non à jour sur `/` ou `/collaborations` | `updateTag(...)` ciblé sur chaque mutation + `invalidateBrandSlugCache()` sur `src/lib/db/queries/brand-slugs.ts` (évite le délai de 60 s du proxy). |
| Collision de slug ou slug invalide | Erreur 500 ou URL cassée | Validation Zod `slugField` + index `UNIQUE` en base traduit en erreur lisible par champ (`ConflictError`). |
| Fuite de fichiers orphelins lors d'un remplacement/suppression | Saturation disque | Suppression asynchrone protégée de l'ancien fichier dans le `StorageDriver` après succès de la transaction DB. |

---

## 6. Matrice des fonctionnalités et des tests

| Sous-phase | Fonctionnalité | Tests unitaires (Vitest) | Tests intégration (PGlite) | Tests E2E & Sécurité (Playwright) |
|---|---|---|---|---|
| **5A** | Statistiques + historique | `statisticsInputSchema` (bornes, vide, négatif) | Transaction `updateStatistics` + `statistics_history` ; refus sans session | Scénario **§14.1** complet (modification → visible sur `/` + `/admin` → persiste après rechargement) ; appel direct sans session refusé |
| **5B** | Pipeline médias & stockage | Validation binaire (rejet `.exe` renommé, rejet SVG, rejet > max), dimensions/WebP, suppression EXIF, anti-path-traversal | `LocalStorageDriver` (`put`, `delete`, `publicUrl`) | Upload valide (logo/miniature) + rejet fichier invalide + `POST /api/admin/upload` sans cookie → 401 + rôle `'user'` → 403 |
| **5C** | Marques partenaires (CRUD + ordre + logo + suppression guidée) | `brandInputSchema`, `reorderIdsSchema`, `deleteBrandSchema` | Unicité slug, `ON DELETE RESTRICT`, détachement en brouillon général, suppression transactionnelle, réordonnancement ; refus sans session | Scénario **§14.2** complet (création avec logo → visible sur `/` et `/collaborations/[slug]` → désactivation → 404 → réactivation → réordonnancement → suppression guidée) ; axe + 390 px |
| **5D** | Contenus du portfolio (CRUD + publication + ordre + miniature) | `portfolioItemInputSchema`, cohérence type/plateforme, lien requis pour publier | Brouillon par défaut, publication, filtre marque/type/statut, réordonnancement, suppression avec nettoyage miniature ; refus sans session | Scénario **§14.3** complet (Reels, TikTok, Story/Highlight, miniatures → publication → visibles sur page marque et portfolio général si coché → liens `_blank`) ; axe + 390 px |
| **5E** | Paramètres + mot de passe | `settingsInputSchema`, `changePasswordSchema` (≥ 12 car.) | `updateSettings` + `changePassword` (révocation autres sessions) ; refus sans session | Modification email/téléphone/hero → visible sur `/` ; changement mot de passe → reconnexion ; `npm run check` + `npm run test:e2e` complets |

---

## 7. Dépendances et décisions à valider avant implémentation

| # | Sujet | Proposition | Coût / Compte |
|---|---|---|---|
| **P5-1** | Dépendances médias (`sharp`, `file-type`, `@aws-sdk/client-s3`) | Installer `sharp` et `file-type` dès la sous-phase 5B (obligatoires pour §7.9). Installer `@aws-sdk/client-s3` pour le pilote `s3` prêt à l'emploi (sans compte ni configuration active). | 0 €, aucun compte |
| **P5-2** | Route locale de service des médias | Créer `GET /api/media/[...path]` pour servir `./.uploads` lorsque `STORAGE_DRIVER=local` (développement et E2E). | 0 €, aucun compte |
| **P5-3** | Image de couverture d'une collaboration (`brands.cover_url`) | Le schéma actuel (`TECHNICAL_ARCHITECTURE.md` §4) prévoit `brands.logo_url` + miniatures par contenu. Proposition : conserver le schéma sans `cover_url` (zéro migration inutile) sauf demande explicite d'ajouter `cover_url` sur la page marque. | — |
| **P5-4** | `brand-slugs.ts` (cache mémoire 60 s du proxy) | Exporter `invalidateBrandSlugCache()` et l'appeler après toute mutation de marque pour que l'activation/désactivation soit immédiate sur `/collaborations/[slug]`. | — |
