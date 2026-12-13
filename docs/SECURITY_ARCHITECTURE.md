# LeenaGlow — Architecture de sécurité de l'administration

> Statut : **règles de conception**, à appliquer à partir de la Phase 4. Aucune de ces protections n'est encore codée (il n'existe ni compte, ni page `/admin`, ni action d'écriture à ce jour).
> Références : cahier §7.2, §9, §14.4 ; documentation Next.js 16 livrée avec le projet (`node_modules/next/dist/docs/app/guides/authentication.md`, `data-security.md`, `authentication-with-cache-components.md`).

## 1. Principe : le proxy n'est jamais une protection

`src/proxy.ts` sert aujourd'hui uniquement à renvoyer un vrai 404 pour les marques inconnues (D24). En Phase 4, il servira **aussi** à rediriger vers la connexion un visiteur sans cookie de session. Ce n'est **qu'un confort** (éviter d'afficher une page vide), pas une barrière :

- il ne lit que la **présence** d'un cookie, sans le valider en base (la documentation Next.js recommande d'éviter les accès base dans le proxy, exécuté à chaque requête et chaque préchargement) ;
- un cookie forgé ou expiré passe le proxy ;
- le matcher peut être mal écrit, contourné par une variante d'URL, ou ne pas couvrir un point d'entrée ;
- **une Server Action n'est pas une page** : elle est appelable par une requête `POST` directe, quelle que soit la page qui l'importe.

Documentation Next.js : *« While Proxy can be useful for initial checks, it should not be your only line of defense in protecting your data. »* et *« A page-level authentication check does not extend to the Server Actions defined within it. »*

**Règle : si l'on supprimait entièrement `proxy.ts`, aucune donnée privée ne devrait devenir lisible ni modifiable.** Un test e2e le vérifie (§6).

## 2. Les couches, de l'extérieur vers la donnée

| # | Couche | Rôle | Suffisante seule ? |
|---|---|---|---|
| 1 | Proxy (`src/proxy.ts`) | Redirection rapide `/admin/*` → `/admin/login` sans cookie | ❌ Confort uniquement |
| 2 | Layout et pages admin (Server Components) | `await requireAdmin()` avant tout rendu de donnée privée ; sinon `redirect('/admin/login')` | ❌ Ne protège pas les actions |
| 3 | **Chaque Server Action / route `/api/admin/*`** | `await requireAdmin()` **en première ligne**, puis validation Zod de toutes les entrées | ✅ Point d'entrée protégé |
| 4 | **Couche d'accès aux données admin** (`src/lib/db/queries/admin.ts`, `import 'server-only'`) | Chaque fonction exportée appelle elle-même `requireAdmin()` avant toute lecture privée ou écriture | ✅ Dernière barrière, même si une action oublie la couche 3 |
| 5 | Base de données | Contraintes (CHECK, UNIQUE, `ON DELETE RESTRICT`), transactions pour les opérations multiples | ✅ Intégrité, pas l'identité |

Les couches 3 **et** 4 sont obligatoires toutes les deux : une erreur dans l'une est rattrapée par l'autre.

## 3. Vérification de session côté serveur

- **Bibliothèque** : Better Auth (décision Phase 0, §3.6 de l'architecture). Hachage scrypt, sessions stockées **en base**, cookie `HttpOnly`, `Secure` en production, `SameSite=Lax`. Aucune cryptographie maison.
- **Fonction unique** `requireAdmin()` dans `src/lib/auth/guard.ts` (`import 'server-only'`) :
  1. lit la session via `auth.api.getSession({ headers: await headers() })` : Better Auth vérifie la signature du cookie **et** l'existence, la validité et l'expiration de la session **en base** ;
  2. vérifie l'autorisation (§4) ;
  3. renvoie l'utilisateur, ou lève une erreur (actions) / redirige (pages).
  Mémoïsée par requête avec `React.cache` pour éviter les lectures répétées.
- Une session révoquée (déconnexion, changement de mot de passe) est refusée immédiatement, car la vérification se fait en base et non sur le seul cookie.
- Avec Cache Components : aucune lecture de session dans un `'use cache'` (interdit et dangereux) ; les pages admin sont dynamiques, derrière `<Suspense>` ; **aucune donnée admin n'est mise en cache côté serveur** dans une portée partagée.

## 4. Vérification des permissions

- Une seule administratrice au départ (cahier §7.2), **mais** on ne déduit jamais « connecté = administrateur » :
  - champ `role` sur l'utilisateur (valeur `admin`), vérifié par `requireAdmin()` ;
  - inscription publique désactivée (`disableSignUp`) : aucun compte ne peut être créé depuis le navigateur ;
  - compte créé uniquement par `npm run admin:create` (terminal, serveur), sans mot de passe par défaut dans le dépôt.
- Toute action vérifie aussi que l'objet visé existe (identifiant UUID validé par Zod) ; jamais d'identifiant ou de rôle lu depuis un champ caché du formulaire.

## 5. Protection des points d'entrée

**Server Actions** (toutes les mutations : statistiques, marques, contenus, médias, paramètres) :
1. `'use server'` dans des fichiers dédiés (`src/app/admin/**/actions.ts`), jamais définies dans un composant client ;
2. première instruction : `const admin = await requireAdmin()` ;
3. validation Zod côté serveur de **chaque** champ (types, bornes, URL `https`, slug) — la validation du navigateur n'est qu'un confort ;
4. appel de la couche d'accès aux données (qui revérifie) ;
5. `revalidateTag` des étiquettes publiques concernées ;
6. valeur renvoyée minimale (`{ ok }` ou erreurs de champs), jamais l'enregistrement brut ni un message technique ;
7. protection CSRF native de Next.js (comparaison `Origin` / `Host` sur les actions) conservée ; `serverActions.allowedOrigins` non élargi.

**API privées** : aucune route `/api/admin/*` n'est prévue (les Server Actions la remplacent). Si l'une devient nécessaire (ex. upload), elle suit exactement les mêmes règles : `requireAdmin()` en première ligne, Zod, réponse minimale, `Cache-Control: no-store`.

**Routes d'authentification** (`/api/auth/*`, gérées par Better Auth) : limitation de débit sur la connexion (5 tentatives/min/IP, stockage **en base** dans `rate_limit`), message d'erreur générique (« Email ou mot de passe incorrect. »), aucune indication sur l'existence du compte.

**Stratégie de détection d'IP (anti-falsification)** : `resolveIpConfig()` dans `src/lib/auth/core.ts` désactive la lecture de `X-Forwarded-For` par défaut (`ipAddressHeaders: []`). En production, seul l'en-tête explicitement injecté par l'infrastructure (`RATE_LIMIT_IP_HEADER`, ex. `x-real-ip` ou `cf-connecting-ip`, complété si besoin par `TRUSTED_PROXY_IPS`) est lu ; en développement et en test, aucun en-tête client n'est accepté. Un attaquant ne peut donc pas contourner le quota en forgeant `X-Forwarded-For`.

**Opérations de base de données** :
- les fonctions d'écriture n'existent que dans `src/lib/db/queries/admin.ts` (`server-only`), chacune protégée par `requireAdmin()` ;
- requêtes paramétrées par Drizzle (pas de SQL concaténé) ;
- opérations multiples (réordonnancement, suppression d'une marque et de ses contenus) dans une **transaction** ;
- suppressions protégées par `ON DELETE RESTRICT` : impossible de supprimer une marque qui a encore des contenus sans le choix explicite prévu en Phase 5 ;
- les lectures publiques (`public-data.ts`) restent filtrées actif + publié et n'exposent aucune colonne interne.

## 6. Aucune confiance dans l'interface ou le navigateur

- Masquer un bouton n'est pas une protection : chaque action est testée **sans passer par l'interface**.
- Aucun secret dans le code client : `BETTER_AUTH_SECRET`, `DATABASE_URL`, clés de stockage restent des variables serveur (jamais `NEXT_PUBLIC_`) ; vérification par recherche dans `.next/static` à chaque phase.
- `/admin` : `robots: noindex`, exclu de `sitemap.xml`, interdit dans `robots.txt` (déjà en place), `Cache-Control: private, no-store`.

**Tests obligatoires (Phase 4, complétés en Phase 5 pour chaque nouvelle action)** :
- chaque URL `/admin/*` sans cookie → redirection ; avec un cookie **forgé** ou **expiré** → redirection (prouve la vérification en base) ;
- appel `POST` direct de chaque Server Action sans session → refus, aucune écriture en base ;
- test d'intégration : chaque fonction de `admin.ts` appelée sans session → erreur, base inchangée ;
- **proxy désactivé** (variable de test) → les pages et actions admin restent inaccessibles ;
- mauvais mot de passe → message générique ; tentatives répétées → blocage ;
- déconnexion → l'ancien cookie ne donne plus accès.
