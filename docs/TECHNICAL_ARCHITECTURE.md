# LeenaGlow — Architecture technique proposée

**Statut :** validée par le client le 13/12/2026, puis ajustée pendant la Phase 1 (voir [DECISIONS.md](DECISIONS.md)).

> **Ajustements de la Phase 1** — base de développement PGlite au lieu de Docker (D1, D2) ; authentification par **Better Auth** au lieu d'une implémentation sur mesure (D6) ; Next.js **16** avec Cache Components (D5) ; TypeScript **6.0** (D4). Versions installées : next 16.5.1, react 19.3.1, drizzle-orm 0.45.4, drizzle-kit 0.31.11, postgres 4.3.0, zod 4.6.7, vitest 5.1.2.

## 1. Contraintes qui déterminent le choix

| Contrainte (source) | Conséquence technique |
|---|---|
| Pages `/collaborations/<slug>` partageables avec titre, description et **Open Graph propres** (§6.4, §11.1) | Le HTML doit contenir les métadonnées **dès la réponse du serveur** : les robots de WhatsApp, Facebook et Instagram n'exécutent pas JavaScript. Un site statique + appels API côté navigateur ne suffit pas. |
| Un changement dans le dashboard apparaît **sans rebuild** (§9) | Rendu serveur avec cache invalidé à la demande. |
| Dashboard authentifié, contrôle serveur sur chaque opération (§7.2, §14.4) | Un backend est indispensable. |
| Persistance réelle, pas de SQLite ni de disque local en serverless (§8, §10.1) | Base PostgreSQL managée + stockage objet pour les images. |
| Leena n'est pas technique (§7.1) | Interface d'administration intégrée au même site, pas un CMS tiers. |
| Prototype en HTML/CSS/JS pur avec une direction artistique aboutie | Porter le CSS du prototype tel quel (tokens, compositions) plutôt que le réécrire dans un framework CSS. |
| Projet maintenu par une petite équipe, sans existant à préserver côté code | Un seul dépôt, un seul langage, un seul déploiement. |

## 2. Vue d'ensemble

```
                    ┌────────────────────────────────────────────┐
 Visiteurs ───────▶ │  Next.js (App Router, TypeScript)          │
 Robots OG          │                                            │
                    │  Site public (Server Components, ISR)      │──┐
 Leena ───────────▶ │  /admin (Server Components + Actions)      │  │ lecture/écriture
                    │  /api/public/* (GET JSON, lecture seule)   │  │ (Drizzle ORM)
                    │  middleware : en-têtes + garde /admin      │  ▼
                    └──────────────┬─────────────────────────────┘ PostgreSQL
                                   │ upload (S3 API)                (Neon)
                                   ▼
                          Stockage objet (Cloudflare R2)
                          images WebP optimisées, URL publiques
```

## 3. Choix et justifications

### 3.1 Frontend + backend : **Next.js 16 (App Router, Cache Components) + React 19 + TypeScript 6**
- **Rendu serveur et cache** : chaque lecture publique est marquée `'use cache'` + `cacheTag(...)`, la page est générée côté serveur avec ses métadonnées, puis **invalidée par étiquette** (`updateTag` / `revalidateTag`) dès que Leena enregistre une modification. Le site reste rapide et toujours à jour, sans rebuild.
- **Un seul projet** pour le site public, le dashboard et l'API : pas de CORS, pas de second serveur à héberger.
- **Server Actions** pour les mutations du dashboard : vérification de l'origine intégrée (protection CSRF), validation et autorisation dans la même fonction serveur.
- **TypeScript** de bout en bout : le schéma de base de données génère les types utilisés par les pages et les formulaires.
- **Composants serveur par défaut** : seules les parties interactives (menu, filtres, brief, animations, formulaires admin) envoient du JavaScript au navigateur.

*Alternatives écartées* : conserver le HTML statique + un backend séparé (deux déploiements, Open Graph impossible par marque sans rendu serveur) ; Astro (très bon pour le contenu, mais moins adapté à un dashboard interactif avec mutations) ; un CMS headless (compte tiers supplémentaire et interface moins simple pour Leena que trois écrans sur mesure).

### 3.2 Styles : **CSS natif (variables + CSS Modules)**, sans framework CSS
- Le prototype est écrit en CSS natif soigné : le porter directement préserve fidèlement le rendu, au lieu de le traduire en classes utilitaires.
- Les tokens (palette, typographies, rayons, ombres) vivent dans un fichier global ; chaque composant a son module CSS, ce qui supprime les conflits de sélecteurs globaux du prototype.
- Le mode sombre est réécrit avec des variables classiques et `@media (prefers-color-scheme: dark)` au lieu de `light-dark()`, pour ne pas casser les couleurs sur les téléphones plus anciens.
- Polices chargées via `next/font` (auto-hébergées, sans requête vers Google au chargement, sans décalage de mise en page).

### 3.3 Animations : **GSAP + ScrollTrigger via npm**
- Déjà utilisés par le prototype pour l'unboxing épinglé, les révélations et les compteurs : les réutiliser évite de réécrire des timelines qui fonctionnent.
- GSAP est gratuit pour tout usage, y compris commercial, depuis la version 3.13.
- Chargé uniquement dans les composants client concernés ; désactivé intégralement sous `prefers-reduced-motion`.

### 3.4 Base de données : **PostgreSQL** (production : **Neon** recommandé)
- Relationnel : les marques et leurs contenus ont une relation forte, avec contraintes (slug unique, clé étrangère, énumérations).
- **Neon** : PostgreSQL serverless qui **se réveille automatiquement** (pas de mise en pause qui casse le site comme sur l'offre gratuite de Supabase), branches de base utiles pour les tests, restauration à un instant donné.
- *Alternative valable* : **Supabase** (base + stockage dans un seul compte). Inconvénient : les projets gratuits sont mis en pause après 7 jours d'inactivité ; à réserver à un plan payant.
- Développement local : **PGlite** (PostgreSQL 17 en WebAssembly, dépendance npm) exposé sur le port 5433 par `npm run db:dev` ; aucun Docker ni installation système. L'application utilise le même pilote `postgres` qu'en production. Un vrai PostgreSQL local ou distant fonctionne en changeant seulement `DATABASE_URL`.

### 3.5 Accès aux données : **Drizzle ORM**
- Schéma en TypeScript, requêtes proches du SQL, **requêtes paramétrées** (protection contre les injections), migrations SQL versionnées et lisibles.
- Plus léger que Prisma (pas de moteur binaire séparé), adapté au serverless.

### 3.6 Authentification : **Better Auth** (bibliothèque éprouvée)
Décision du client : pas d'implémentation cryptographique maison. Better Auth 1.7 couvre exactement le besoin, une seule administratrice avec email et mot de passe :
- mot de passe haché (scrypt) par la bibliothèque, sessions stockées en base, cookies `HttpOnly`, `Secure` en production, `SameSite=Lax` ;
- **inscription publique désactivée** (`disableSignUp`) ;
- limitation de débit intégrée sur la connexion ;
- adaptateur Drizzle officiel : ses tables (`user`, `session`, `account`, `verification`) sont ajoutées par une migration dédiée en Phase 4 ;
- compatibilité vérifiée : peer dependencies `next ^16`, `drizzle-orm ^0.45.2`, `zod ^4`.

Détail et règles obligatoires : [SECURITY_ARCHITECTURE.md](SECURITY_ARCHITECTURE.md). Garde à plusieurs niveaux : `proxy.ts` (le nouveau nom du middleware dans Next.js 16) redirige `/admin/*` sans cookie vers la connexion, **et** chaque page, Server Action et route admin revérifie la session côté serveur (la documentation Next.js 16 rappelle que le proxy seul ne suffit jamais).

Premier compte : script `npm run admin:create`, qui demande l'email et le mot de passe dans le terminal et crée le compte par l'API serveur de Better Auth. **Aucun mot de passe par défaut dans le dépôt.** Le secret de session (`BETTER_AUTH_SECRET`) est une variable d'environnement serveur.

*Écarté* : Auth.js (son mode identifiant/mot de passe est déconseillé par ses auteurs) ; Supabase Auth (impose Supabase).

### 3.7 Stockage des images : **Cloudflare R2** (compatible S3), avec un pilote local en développement
- Persistant, indépendant des redéploiements, sans frais de sortie de bande passante, 10 Go inclus dans l'offre gratuite.
- Interface `StorageDriver` (`put`, `get`, `exists`, `delete`, `publicUrl`, `keyFromUrl`) avec deux implémentations : `local` (dossier `.uploads` servi via `GET /api/media/[...path]` en développement/tests, **non persistant en serverless**) et `s3` (R2 / S3 via `@aws-sdk/client-s3`, inactif tant que `STORAGE_DRIVER=local`). Changer de fournisseur = changer des variables d'environnement.
- Pipeline d'upload côté serveur :
  1. Limite de taille (5 Mo par défaut, configurable).
  2. Détection du **type réel par signature binaire** (`file-type`), liste blanche JPEG / PNG / WebP / AVIF ; tout le reste refusé (dont SVG, qui peut contenir du script).
  3. Ré-encodage par **`sharp`** : redimensionnement (logo 600 px, miniature 1080 px de haut en 9:16, photo 1600 px), conversion WebP, **suppression des métadonnées EXIF** (localisation GPS des photos de téléphone).
  4. Nom de fichier généré (`brands/<uuid>.webp`), jamais celui de l'utilisateur.
  5. Seule l'URL est enregistrée en base ; l'ancien fichier est supprimé lors d'un remplacement.

### 3.8 Validation : **Zod**
Schémas partagés entre le formulaire (retour immédiat à Leena) et le serveur (validation qui fait foi). Les valeurs numériques sont des entiers ≥ 0 ; les URL externes doivent être en `https://` ; les slugs suivent `^[a-z0-9]+(-[a-z0-9]+)*$`.

### 3.9 Hébergement : **Vercel** (recommandé) ou **Netlify**
| Critère | Vercel Pro | Netlify (gratuit) |
|---|---|---|
| Support Next.js (ISR, revalidation, images) | Natif, de référence | Bon, via adaptateur officiel |
| Usage commercial | Oui | Oui |
| Coût | ~20 $/mois | 0 $ dans les limites de l'offre |
| Note | L'offre gratuite Hobby **interdit** l'usage commercial : non adaptée à un site professionnel client. | Limites de crédits mensuelles à surveiller. |

**Recommandation** : Vercel Pro si le budget du client le permet ; sinon Netlify gratuit. Le code reste identique dans les deux cas. **Décision à prendre par vous / le client.**

### 3.10 Sécurité transverse
- En-têtes : `Content-Security-Policy` (scripts limités au site, images limitées au site et au domaine de stockage), `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`.
- Toutes les données dynamiques sont rendues par React (échappement automatique) ; aucun `dangerouslySetInnerHTML` avec des données saisies.
- Liens externes : `target="_blank" rel="noopener noreferrer"` ; URL validées en `https`.
- Erreurs : messages génériques côté client, détail uniquement dans les journaux serveur.
- `/admin` exclu du sitemap, `robots: noindex`.
- Secrets uniquement en variables d'environnement serveur (jamais préfixées `NEXT_PUBLIC_`), `.env.example` sans valeur réelle, `.env*` dans `.gitignore`.

## 4. Modèle de données

```text
user / session / account / verification   (Phase 4 — schéma Better Auth, migration dédiée)

statistics                       (une seule ligne : id = 1, CHECK id = 1)
  instagram_followers int ≥ 0 · instagram_following int ≥ 0 NULL
  tiktok_followers int ≥ 0 · tiktok_likes int ≥ 0 · most_viewed_video int ≥ 0
  updated_at

statistics_history               (historique simple, une ligne par enregistrement)
  id · mêmes colonnes · recorded_at

brands
  id uuid PK · name text NOT NULL · slug text UNIQUE NOT NULL
  logo_url text NULL · description text NULL · category text NULL
  display_order int NOT NULL DEFAULT 0 · is_active bool NOT NULL DEFAULT true
  created_at · updated_at
  INDEX(is_active, display_order)

portfolio_items
  id uuid PK
  brand_id → brands NULL  ON DELETE RESTRICT   ← interdit la suppression silencieuse
  title text NOT NULL · description text NULL
  content_type enum(instagram_reel, instagram_story, instagram_highlight,
                    tiktok_video, ugc_photo, unboxing, other)
  platform enum(instagram, tiktok, other)
  external_url text NULL (https) · thumbnail_url text NULL
  category enum(skincare, maquillage, cheveux, hygiene, autre)
  publication_date date NULL · display_order int · is_published bool DEFAULT false
  show_in_general_portfolio bool DEFAULT true
  created_at · updated_at
  INDEX(brand_id, is_published, display_order)
  INDEX(is_published, show_in_general_portfolio, display_order)

settings                          (une seule ligne)
  contact_email · contact_phone · whatsapp_number · instagram_url · tiktok_url
  hero_tagline · availability_label NULL · updated_at
```

**Suppression d'une marque** : `ON DELETE RESTRICT` empêche d'effacer des contenus par accident. Le dashboard affiche le nombre de contenus liés et propose : (a) désactiver la marque (recommandé, tout est conservé) ; (b) détacher les contenus (ils deviennent des contenus généraux, non publiés) puis supprimer ; (c) supprimer la marque et ses contenus, après saisie du nom de la marque pour confirmer.

**Implémenté en Phase 1** : `src/lib/db/schema.ts`, migration `drizzle/0000_init.sql` (énumérations, contraintes CHECK, clé étrangère RESTRICT, index).

**Données initiales (seed idempotent)** : les 10 marques du §2.3 (slugs `bissane-lab`, `biova`, `aveelo`, `vg`, `protelisse`, `natlyne`, `sugarbear`, `rimene`, `glow-me`, `nara`) ; statistiques du 13/12/2026 ; paramètres de contact du §1.3. **Aucun contenu de portfolio inventé.**

## 5. Routes

### Site public
| Route | Rendu | Contenu |
|---|---|---|
| `/` | ISR, tags `stats`, `brands`, `portfolio`, `settings` | One-page complète |
| `/collaborations` | ISR, tag `brands` | Toutes les marques actives |
| `/collaborations/[slug]` | ISR, tags `brand:<slug>`, `portfolio` ; 404 si inactive | Page marque |
| `/sitemap.xml`, `/robots.txt` | Dynamiques | Marques actives incluses, `/admin` exclu |
| `/opengraph-image` | Génération serveur | Image de partage par page |

### API publique (lecture seule, données publiées uniquement)
`GET /api/public/statistics` · `GET /api/public/brands` · `GET /api/public/brands/[slug]` · `GET /api/public/portfolio?category=` — utiles pour un usage futur (application, intégration) ; les pages lisent directement la base côté serveur.

### Administration
| Route | Rôle |
|---|---|
| `/admin/login` | Connexion |
| `/admin` | Vue d'ensemble |
| `/admin/statistiques` | Édition des chiffres + historique |
| `/admin/marques`, `/admin/marques/nouvelle`, `/admin/marques/[id]` | CRUD marques |
| `/admin/contenus`, `/admin/contenus/nouveau`, `/admin/contenus/[id]` | CRUD contenus |
| `/admin/parametres` | Coordonnées, liens, mot de passe |

Les mutations (`login`, `logout`, `updateStatistics`, `createBrand`, `updateBrand`, `reorderBrands`, `deleteBrand`, `createItem`, `updateItem`, `reorderItems`, `deleteItem`, `uploadImage`, `updateSettings`) sont des **Server Actions** qui appellent toutes `requireAdmin()` en première ligne. Elles correspondent aux routes indicatives `POST/PUT/DELETE /api/admin/*` du §9.

## 6. Organisation du code

```
src/
  app/
    (public)/            page.tsx, collaborations/, layout public (nav, footer, WhatsApp)
    admin/               login/, (protected)/ layout + pages
    api/public/          route handlers GET
    sitemap.ts, robots.ts
  components/
    public/              Hero/, Services/, Unboxing/, Portfolio/, Brands/, Brief/, …
    admin/               formulaires, tableaux, ImageUpload, ConfirmDialog
    ui/                  Button, Logo, ContentCard, EmptyState
  lib/
    db/                  schema.ts, client.ts, queries/ (public.ts, admin.ts)
    auth/                password.ts, session.ts, rate-limit.ts, require-admin.ts
    storage/             driver.ts, local.ts, s3.ts, process-image.ts
    validation/          schemas Zod
    format.ts            formatage « 22,3 K », dates FR
  styles/                tokens.css, globals.css
drizzle/                 migrations SQL
scripts/                 migrate.ts, seed.ts, create-admin.ts (Phase 4)
tests/                   unit/, integration/ (Vitest), e2e/ (Playwright, Phase 2)
reference/prototype-html/  prototype d'origine, non modifié
```

## 7. Variables d'environnement (`.env.example`)

```
DATABASE_URL=postgres://...
DATABASE_MAX_CONNECTIONS=5      # 1 avec PGlite en développement
SITE_URL=https://www.exemple.com
BETTER_AUTH_SECRET=             # Phase 4
STORAGE_DRIVER=local            # local | s3
S3_ENDPOINT= S3_REGION=auto S3_BUCKET= S3_ACCESS_KEY_ID= S3_SECRET_ACCESS_KEY=
S3_PUBLIC_BASE_URL=
UPLOAD_MAX_BYTES=5242880
```

## 8. Sauvegarde et persistance
- **Base** : restauration à un instant donné fournie par Neon (durée selon le plan) **+** export `pg_dump` automatique hebdomadaire (tâche planifiée GitHub Actions) chiffré vers un bucket R2 distinct, conservation 12 semaines. Procédure de restauration documentée et testée une fois avant la mise en ligne.
- **Images** : le bucket R2 est la source ; une copie hebdomadaire vers un second bucket est prévue dans la même tâche.
- **Code** : dépôt git (à créer, hébergement à choisir avec vous).

## 9. Stratégie de tests
- **Vitest** : formatage des nombres, génération et validation des slugs, schémas Zod, détection de type d'image, hachage et vérification de session, génération du message de brief.
- **Tests d'intégration** (Vitest + PGlite en mémoire, vraies migrations) : requêtes publiques (n'exposent jamais une marque inactive ni un contenu brouillon), règles de suppression, seed idempotent.
- **Playwright** : les scénarios d'acceptation §14.1 à §14.4 de bout en bout, dont les tentatives d'accès non authentifiées aux pages et actions admin ; parcours mobile (390 px) et desktop (1440 px) ; vérification axe-core (accessibilité).
- Chaque résultat est consigné dans `docs/TEST_REPORT.md` avec la commande exécutée et sa sortie. Aucun test n'est déclaré réussi sans avoir été exécuté.

## 10. Dépendances prévues (et uniquement celles-ci au départ)

| Paquet | Raison |
|---|---|
| `next`, `react`, `react-dom`, `typescript` | Socle |
| `drizzle-orm`, `postgres`, `drizzle-kit` (dev) | Base de données |
| `@electric-sql/pglite`, `@electric-sql/pglite-socket` (dev) | Base de développement et de tests sans Docker |
| `server-only`, `dotenv` (dev) | Isolation du code serveur, variables des scripts |
| `zod` | Validation |
| `better-auth` | Authentification (Phase 4) |
| `sharp`, `file-type` | Traitement et vérification des images |
| `@aws-sdk/client-s3` | Stockage R2/S3 |
| `gsap` | Animations du prototype |
| `vitest`, `@playwright/test`, `@axe-core/playwright` (dev) | Tests |
| `tsx` (dev) | Scripts migrate, seed, création d'admin |
