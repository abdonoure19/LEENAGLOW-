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
