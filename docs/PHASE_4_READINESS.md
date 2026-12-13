# Phase 4 — Analyse de préparation (authentification et socle du dashboard)

> Document préparatoire, rédigé le 14/12/2026 après clôture de la Phase 3. **Rien de la Phase 4 n'est codé.** Source : `docs/IMPLEMENTATION_PLAN.md` (Phase 4), cahier §7.1 à §7.4, §14.4, `docs/SECURITY_ARCHITECTURE.md`.

## 1. Position dans le plan et dépendances

- **Prévu** : « Authentification et socle du dashboard » — un `/admin` inaccessible sans connexion, avec une connexion robuste.
- **Dépend de** : Phase 1 (base, schéma Drizzle, migrations, variables d'environnement, en-têtes) — ✅ en place.
- **Ne dépend pas** des Phases 2 et 3, mais doit **cohabiter** avec `src/proxy.ts` créé en Phase 3 (404 des marques).
- **Bloque** : Phase 5 (toutes les opérations de gestion exigent `requireAdmin()`).
- **Hors périmètre** (Phase 5) : CRUD statistiques / marques / contenus / médias / paramètres, changement de mot de passe depuis l'interface.

## 2. Objectifs

1. Une seule administratrice peut se connecter et se déconnecter de façon sûre.
2. Aucune page, action ou donnée privée n'est accessible sans session valide **vérifiée côté serveur**, indépendamment du proxy.
3. Le premier compte est créé par une procédure documentée, sans mot de passe par défaut.
4. Un socle de dashboard (mise en page, navigation, vue d'ensemble en lecture seule) prêt à recevoir la Phase 5.

## 3. Fonctionnalités

| Fonctionnalité | Détail | Cahier |
|---|---|---|
| Connexion | `/admin/login` : email + mot de passe, erreurs génériques, état de chargement, accessible au clavier ; aucun lien d'inscription | §7.2 |
| Déconnexion | Bouton dans le dashboard ; session supprimée en base | §7.2 |
| Sessions | Better Auth, sessions en base, cookie `HttpOnly` / `Secure` (prod) / `SameSite=Lax` | §7.2 |
| Inscription désactivée | `emailAndPassword.disableSignUp: true` | §7.2 |
| Limitation de débit | Sur la connexion, stockage en base | §14.4 |
| Création du compte | `npm run admin:create` (saisie dans le terminal, mot de passe masqué, longueur minimale) ; `npm run admin:reset-password` | §7.2 |
| Garde serveur | `requireAdmin()` (session en base + rôle `admin`) dans le layout, chaque page, chaque action | §7.2, §14.4 |
| Proxy | Ajout d'une redirection optimiste `/admin/*` → `/admin/login` si aucun cookie, **sans** toucher à la logique 404 des marques | — |
| Layout admin | Barre latérale (desktop), navigation adaptée au mobile ; les 7 entrées du §7.3 (Vue d'ensemble, Statistiques, Marques, Contenus, Aperçu du site, Paramètres, Déconnexion) ; les rubriques de la Phase 5 affichent « Disponible prochainement », sans bouton factice | §7.3 |
| Vue d'ensemble | Les 7 éléments du §7.4 lus en base : abonnés Instagram, abonnés TikTok, J'aime TikTok, vues de la vidéo la plus vue, marques actives, contenus publiés, date de dernière mise à jour des statistiques ; 4 raccourcis : « Voir les collaborations » (ouvre `/collaborations`) actif, « Modifier les statistiques », « Ajouter une marque », « Ajouter une vidéo » signalés comme disponibles en Phase 5 | §7.4 |
| Non-indexation | `robots: noindex`, `Cache-Control: no-store` sur `/admin` | §11.1 |

## 4. Architecture concernée

- **Bibliothèque** : `better-auth@1.7.30` (vérifiée le 14/12/2026 : peer `next ^16`, `react ^19`, `drizzle-orm ^0.45.2`, `drizzle-kit >=0.31.4` — compatibles avec le projet). Télémétrie désactivée par défaut dans le code de la bibliothèque ; elle sera **aussi** désactivée explicitement (`telemetry: { enabled: false }`).
- **Base** : 4 tables Better Auth (`user`, `session`, `account`, `verification`) + table de limitation de débit, ajoutées au schéma Drizzle et par une **migration dédiée** (`drizzle/0001_…`). Champ supplémentaire `user.role` (`admin`).
- **Couches de protection** : voir `docs/SECURITY_ARCHITECTURE.md` (proxy = confort ; layout/pages, Server Actions et couche d'accès aux données = protections réelles).
- **Next.js 16 / Cache Components** : la lecture de la session (`headers()`) est une donnée de requête ; les composants qui la lisent sont placés derrière `<Suspense>` et ne sont **jamais** dans un `'use cache'`. Les pages publiques restent statiques et ne lisent jamais la session.
- **Variables d'environnement** : `BETTER_AUTH_SECRET` (≥ 32 caractères, validé par Zod au démarrage, obligatoire en production), `SITE_URL` réutilisé comme `baseURL`.

## 5. Fichiers prévus

**Créés**
- `src/lib/auth/auth.ts` — configuration Better Auth (serveur uniquement).
- `src/lib/auth/guard.ts` — `getAdminSession()`, `requireAdmin()` (`server-only`, `React.cache`).
- `src/lib/auth/auth-client.ts` — client minimal pour le formulaire de connexion (aucun secret).
- `src/app/api/auth/[...all]/route.ts` — gestionnaire Better Auth.
- `src/app/admin/login/page.tsx` (+ formulaire client, module CSS).
- `src/app/admin/(protected)/layout.tsx`, `page.tsx` (vue d'ensemble), `loading.tsx`.
- `src/components/admin/*` — barre latérale, navigation mobile, carte d'indicateur, bouton de déconnexion.
- `src/lib/db/queries/admin.ts` — lectures de la vue d'ensemble, chacune protégée par `requireAdmin()`.
- `scripts/create-admin.ts`, `scripts/reset-admin-password.ts`.
- `drizzle/0001_*.sql` — migration des tables d'authentification.
- Tests : `tests/unit/guard.test.ts`, `tests/integration/auth.test.ts`, `tests/e2e/admin.spec.ts`.

**Modifiés**
- `src/lib/db/schema.ts` (tables Better Auth), `src/lib/env.ts` (+ `BETTER_AUTH_SECRET`), `.env.example`.
- `src/proxy.ts` (matcher élargi à `/admin/:path*`, redirection optimiste ; branche marques inchangée).
- `package.json` (dépendance `better-auth`, scripts `admin:*`), `scripts/e2e-fixtures.ts` (compte admin de test, base e2e uniquement).
- `next.config.ts` (en-têtes `no-store` sur `/admin` si nécessaire).
- Docs : `README.md` (création du compte), `TEST_REPORT.md`, `FEATURE_MATRIX.md` (§3), `IMPLEMENTATION_PLAN.md`, `DECISIONS.md`.

## 6. Risques techniques

| Risque | Conséquence | Parade |
|---|---|---|
| Se reposer sur le proxy | Données exposées par un appel direct | Architecture en couches ; test « proxy désactivé » |
| Action serveur sans garde | Écriture anonyme par `POST` direct | `requireAdmin()` dans l'action **et** dans la couche de données ; test de chaque action sans cookie |
| Session lue dans un `'use cache'` | Données d'une session servies à une autre | Interdit ; aucune lecture de session hors composants dynamiques ; revue de code |
| Limitation de débit en mémoire | Inefficace sur plusieurs instances serverless | Stockage en base |
| Proxy : logique 404 des marques cassée | Régression Phase 3 | Suite e2e collaborations rejouée ; matcher testé |
| Génération du schéma Better Auth | Le CLI Better Auth n'est pas installé ; `npx` le téléchargerait | Écrire les tables Drizzle à partir de la documentation de la version installée, puis `drizzle-kit generate` ; tests d'intégration sur la migration |
| PGlite (connexion unique) | Blocages pendant les tests | `DATABASE_MAX_CONNECTIONS=1` déjà en place ; tests e2e sur base éphémère |
| Cookies `Secure` en local (http) | Connexion impossible en dev | `Secure` seulement en production (comportement par défaut de Better Auth) |
| Perte du mot de passe | Accès bloqué | `admin:reset-password` documenté (accès serveur requis) |
| Horloge / expiration | Sessions trop longues | Durée de session définie (décision D-4 ci-dessous) |

## 7. Tests nécessaires

- **Unitaires** : `requireAdmin()` refuse sans session, refuse un utilisateur sans rôle `admin`, accepte l'admin ; validation de `BETTER_AUTH_SECRET`.
- **Intégration (PGlite + vraies migrations)** : migration des tables d'auth ; création d'admin par script (mot de passe haché, jamais en clair) ; inscription publique refusée ; fonctions de `admin.ts` refusées sans session.
- **E2E (Playwright, base éphémère)** :
  - chaque URL `/admin/*` sans cookie → redirection vers `/admin/login` ;
  - cookie forgé, puis cookie d'une session supprimée → redirection ;
  - `POST` direct vers `/api/auth/sign-up/email` → refus ;
  - mauvais mot de passe → message générique identique pour un email inconnu ;
  - tentatives répétées → blocage (429) ;
  - connexion → vue d'ensemble avec les 7 éléments du §7.4 issus de la base → déconnexion → retour arrière : pas d'accès ;
  - page admin rendue **sans proxy** (variable de test) → toujours inaccessible ;
  - `/admin` : en-têtes `noindex` et `no-store` ; absent du sitemap ;
  - aucune chaîne secrète dans `.next/static` ;
  - accessibilité axe de `/admin/login` et du dashboard ; utilisable à 390 px ;
  - suites Phases 2 et 3 inchangées et vertes.

## 8. Critères d'acceptation

1. Scénario §14.4 complet, prouvé par les tests ci-dessus.
2. Aucun mot de passe ni secret dans le dépôt, le bundle client ou les journaux.
3. Le compte de développement est créé uniquement par `npm run admin:create`.
4. Supprimer la redirection du proxy ne rend aucune donnée privée accessible.
5. Le site public garde exactement le même comportement (tests Phases 2 et 3 verts, pages publiques toujours statiques).
6. `npm run check`, `npm run test:e2e`, `next build` et `npm audit --omit=dev` sans erreur.
7. Documentation à jour (README, rapports, décisions).

## 9. Décisions à valider avant de commencer

| # | Décision | Proposition |
|---|---|---|
| D-1 | Ajout de la dépendance `better-auth@1.7.30` (aucun compte, aucun coût, télémétrie coupée) | Oui (déjà retenue en Phase 0) |
| D-2 | Rôle explicite `admin` vérifié en plus de la session | Oui |
| D-3 | Longueur minimale du mot de passe | 12 caractères |
| D-4 | Durée de session | 7 jours, prolongée à l'usage (renouvellement quotidien) ; déconnexion sur tous les appareils au changement de mot de passe (Phase 5) |
| D-5 | Limitation de débit de la connexion | 5 tentatives par minute et par adresse, stockage en base |
| D-6 | Email du compte | En développement : compte de test local ; le compte réel de Leena sera créé **avec elle** en Phase 7 |
| D-7 | URL de connexion | `/admin/login` |
