# Journal des décisions techniques

Format : date — décision — raison — conséquence. Les décisions validées par le client sont marquées ✔.

## 13/12/2026 — Validées par le client à l'issue de la Phase 0 ✔
1. Retrait de la section « Studio 3D ».
2. Suppression du loader de 2,4 s.
3. V1 en français uniquement.
4. Les 10 liens de Reels du prototype ne sont pas importés avant confirmation de Leena.
5. Reprise fidèle de la direction artistique et du CSS du prototype.
6. Stack Next.js + TypeScript + PostgreSQL + Drizzle + Cloudflare R2, chaque choix étant vérifié pendant l'implémentation.
7. Aucun compte externe et aucun coût ; comptes de production idéalement au nom du client.
8. Authentification : solution éprouvée plutôt qu'une implémentation cryptographique maison.
9. Aucun contenu non confirmé par Leena en public ; aucune image générée présentée comme une vraie photo de Leena ; ressources du prototype conservées.

## Phase 1

**D1 — Base de développement : PGlite au lieu de Docker.**
Raison : le client souhaite éviter Docker. PGlite est PostgreSQL 17 en WebAssembly, installé comme simple dépendance npm, sans service système ni compte. `@electric-sql/pglite-socket` l'expose sur le port 5433 : l'application, les scripts et drizzle-kit utilisent exactement le même pilote (`postgres`) qu'en production.
Conséquence : un vrai PostgreSQL (local ou distant) fonctionne sans changement de code, via `DATABASE_URL`.

**D2 — Une connexion par processus en développement (`DATABASE_MAX_CONNECTIONS=1`).**
Constat (test réel) : le build échouait avec `RangeError: Index out of range` quand plusieurs requêtes simultanées passaient par le multiplexeur de PGlite (limite documentée par PGlite : « not all cases might be covered »). Avec une connexion par processus, les builds successifs ont tous réussi (le dernier contrôlé par son code de sortie : 0, sans erreur).
Conséquence : limite propre au développement. En production (PostgreSQL réel), valeur 5 ou plus.

**D3 — Requêtes préparées désactivées (`prepare: false`).**
Raison : compatibilité avec les poolers de connexions (Neon, PgBouncer) et avec PGlite. Un test a montré qu'avec les requêtes préparées et plusieurs connexions, le multiplexeur PGlite se bloque. Les requêtes restent paramétrées (protection contre les injections inchangée).

**D4 — TypeScript 6.0.3 et non 7.0.2.**
Raison : `eslint-config-next@16.5.1` exige `typescript < 6.1`. TypeScript 7 (réécriture native) n'est pas encore pris en charge par l'outillage Next.js.

**D5 — Next.js 16 avec Cache Components.**
`'use cache'` + `cacheTag` sur chaque lecture publique ; filet de sécurité `cacheLife('hours')`. En phase 5, chaque modification du dashboard invalidera l'étiquette concernée (`updateTag` / `revalidateTag`). Vérifié : base arrêtée, la page publique continue d'être servie avec les dernières valeurs valides (exigence §9). Conséquence : la base doit être joignable pendant `next build`.

**D6 — Authentification : Better Auth (remplace l'implémentation sur mesure prévue en Phase 0).**
Raison : demande du client d'utiliser une solution éprouvée. Better Auth 1.7 : connexion email/mot de passe, hachage scrypt, sessions en base, limitation de débit intégrée, inscription publique désactivable, adaptateur Drizzle officiel ; compatibilité de version vérifiée (`next ^16`, `drizzle-orm ^0.45.2`, `zod ^4`). Mise en œuvre en Phase 4, avec ses tables ajoutées par une migration dédiée. Auth.js écarté : son mode identifiant/mot de passe est explicitement déconseillé par ses auteurs.

**D7 — CSP sans nonce.**
Raison : un nonce impose le rendu dynamique de toutes les pages et supprime le cache statique. `script-src 'self' 'unsafe-inline'` est requis par Next.js sans nonce ; aucun script tiers n'est autorisé, et React échappe toutes les données. À réévaluer en Phase 6 (option : intégrité des sous-ressources, SRI).

**D8 — Format compact arrondi à l'inférieur.**
22 399 s'affiche « 22,3 K » et non « 22,4 K » : on n'affiche jamais une audience supérieure à la valeur réelle. Calcul en entiers (dixièmes) pour éviter les erreurs d'arrondi flottant.

**D9 — Le seed ne recrée ni n'écrase rien.**
Les marques ne sont insérées que si la table est vide ; les statistiques et paramètres seulement s'ils n'existent pas. Une marque supprimée ou un chiffre mis à jour par Leena n'est donc jamais réinitialisé par un redéploiement.

**D10 — Suppression d'une marque : `ON DELETE RESTRICT`.**
La base refuse la suppression d'une marque qui a encore des contenus (erreur 23001, traduite en message clair). Le parcours guidé (désactiver / détacher / supprimer) sera construit en Phase 5.

**D11 — Contenus en brouillon par défaut.**
`is_published` vaut `false` par défaut en base : rien n'apparaît publiquement sans action explicite de Leena. Un contenu publié doit avoir un lien vers la publication d'origine (sauf photo UGC), et ce lien doit pointer vers la plateforme déclarée.

**D12 — Polices auto-hébergées via `next/font`.**
Aucune requête vers Google côté visiteur (vie privée, performance, CSP `font-src 'self'`).

**D13 — Fichier SVG du logo non fourni.**
La reconstitution du prototype est isolée dans `src/components/ui/Logo.tsx` : il suffira de remplacer ce seul fichier.

## Phase 2

**D14 — Section « À propos » sans photo.**
Aucun portrait n'a été fourni : composition typographique (devise « Only honest reviews. », trois piliers). Aucune image générée, aucun portrait de substitution. « Créatrice et maman » et « Professeure d'anglais » ne sont pas affichés tant que Leena ne l'a pas validé.

**D15 — Textes non validés neutralisés.**
Les promesses du prototype non confirmées (« Script inclus », « Sous-titres », langues, « retouches incluses », délais de la FAQ) ont été retirées ou reformulées sans engagement. Textes centralisés dans `src/content/home.ts`.

**D16 — Portfolio vide = état vide honnête.**
Aucun contenu n'est publié en base : la section affiche « Les réalisations arrivent bientôt ici » avec les liens réels Instagram et TikTok. Les filtres n'apparaissent que s'il existe au moins deux catégories. Cartes sans miniature : visuel illustratif + badge « Visuel provisoire ». Aucune fausse interface Instagram.

**D17 — Pas de liens vers `/collaborations/<slug>` avant la Phase 3.**
Évite des liens cassés. Les composants acceptent déjà le lien (`hrefFor`, `brandHref`).

**D18 — Pannes de base : dégradation par section.**
Les lectures publiques passent par `readOr()` : si la base est indisponible et qu'aucune version n'est en cache, la section concernée affiche un repli au lieu de faire échouer la page. Pendant le build, l'erreur est relancée : on ne publie jamais une page générée sans données.

**D19 — `fetch_types: false` pour postgres.js.**
Sans cela, postgres.js ouvre une seconde connexion pour découvrir les types tableaux pendant que la première envoie ses requêtes en pipeline ; PGlite mélange les deux (erreur « unnamed prepared statement does not exist » au build). Le schéma n'a aucune colonne tableau : l'option est sans effet fonctionnel, et économise un aller-retour en production.

**D20 — Couleur de texte secondaire assombrie.**
`--soft` passe de `#5e6c62` (prototype) à `#4f5c53` : le contraste sur le beige sable était de ~4,1:1, sous le seuil AA (4,5:1). Les noms défilants des marques passent de 38 % à 60 % d'opacité (≥ 3:1 pour du grand texte). Écart visuel minime.

**D21 — Animations.**
GSAP est chargé à la demande, uniquement côté client ; le contenu est visible sans JavaScript (états initiaux posés par le script), tout est annulé si « mouvement réduit » est demandé. `lagSmoothing(0)` : sur un appareil lent, l'introduction ne s'étire pas. Pas de loader.

**D22 — Tests de bout en bout isolés.**
Playwright utilise Edge déjà installé (aucun téléchargement), une base PGlite éphémère en mémoire (port 5434) et un build séparé (`.next-e2e`). Les données « TEST … » (`scripts/e2e-fixtures.ts`) ne peuvent s'insérer que dans cette base : le script refuse toute autre adresse.

## Phase 3

**D23 — « Marque publiée » = marque active.**
Le schéma n'a qu'un indicateur `is_active` pour les marques : une marque active est publique, une marque inactive est introuvable (404) partout, y compris son image de partage et le plan du site. Les contenus d'une page marque sont ceux qui sont publiés et rattachés à la marque, qu'ils soient cochés « portfolio général » ou non.

**D24 — Vrai code 404 grâce au proxy.**
Avec Cache Components, la page commence à être envoyée (statut 200) avant que `notFound()` ne s'exécute ; Next.js ajoute alors seulement `noindex`. `src/proxy.ts` vérifie le slug avant le rendu (une colonne, liste gardée 60 s en mémoire) et réécrit vers une page 404 avec le statut 404. Un slug mal formé est refusé sans requête. En cas de panne de base, le proxy laisse passer et la page applique elle-même `notFound()`. La Phase 4 étendra ce même fichier pour protéger `/admin`.

**D25 — Pages marque pré-générées, nouvelles marques à la demande.**
`generateStaticParams` renvoie les marques actives au build ; une marque créée ensuite est rendue à la première visite puis mise en cache (testé). Cache Components impose au moins un paramètre : sans aucune marque, un slug factice invalide est renvoyé (404 sans requête). Étiquettes de cache : `brand:<slug>`, `brands`, `portfolio`, revalidation horaire en attendant l'invalidation par le dashboard (Phase 5).

**D26 — Aucun faux logo, aucune image de marque inventée.**
Sans logo fourni, l'identité de la marque est une composition purement typographique « Leena × Marque » (page) ou un numéro d'ordre (carte). L'image de partage (1200×630) est générée côté serveur avec les polices du site, sans aucun visuel de la marque. Polices vendues dans `assets/fonts/` (licence OFL, copiées des paquets @fontsource sans ajouter de dépendance).

**D27 — Pas de routes `GET /api/public/*` pour l'instant.**
Prévues dans le plan, elles n'ont aucun consommateur : les pages lisent la base côté serveur. Les créer maintenant ajouterait une surface d'attaque et du code non utilisé. À ajouter si une application ou une intégration en a besoin.

## Phase 4

**D28 — Validation des choix d'authentification (D-1 à D-7 de `PHASE_4_READINESS.md`).** ✔
`better-auth@1.7.30` (`telemetry: { enabled: false }`), rôle explicite `admin` vérifié par `requireAdmin()` (`server-only`, `React.cache`), mot de passe de 12 caractères minimum, session de 7 jours renouvelée quotidiennement à l'usage, inscription publique désactivée (`disableSignUp: true`), connexion sur `/admin/login`, création du compte via `npm run admin:create` et réinitialisation via `npm run admin:reset-password` (sans mot de passe par défaut dans le dépôt).

**D29 — Détection d'adresse IP pour la limitation de débit (`rateLimit`).**
Better Auth lit par défaut `X-Forwarded-For`, ce qui permettrait à un client de falsifier son IP en l'absence d'un proxy inverse qui écrase l'en-tête. Désormais, `ipAddressHeaders` est vide (`[]`) en développement/test (repli sur `127.0.0.1`, vérifié par test E2E avec `X-Forwarded-For` falsifié) et n'utilise en production que `RATE_LIMIT_IP_HEADER` (et `TRUSTED_PROXY_IPS` optionnel) lorsqu'ils sont explicitement configurés ; sans en-tête de confiance, Better Auth bascule vers un seau partagé (`no-trusted-ip`).

**D30 — Déconnexion avec rafraîchissement du routeur (`router.push` + `router.refresh`).**
À la déconnexion, `LogoutButton` appelle `authClient.signOut()` (suppression de la session en base et effacement du cookie), puis navigue vers `/admin/login` avec `router.push('/admin/login')` suivi de `router.refresh()` afin de conserver une entrée d'historique cohérente et d'invalider le cache routeur côté client.

## Phase 5

**D31 — Vérification directe du slug dans `brand-slugs.ts` (suppression du cache mémoire 60 s).**
En environnement multi-instances ou avec des runtimes séparés (Proxy vs Server Actions), un cache mémoire local de 60 s empêche la prise en compte immédiate d'une marque nouvellement créée ou désactivée (constaté en E2E). `isActiveBrandSlug()` exécute désormais une requête indexée d'une seule ligne sur l'index unique `brands.slug` après validation de forme par `isValidSlug()`, garantissant une cohérence immédiate et multi-instances.

