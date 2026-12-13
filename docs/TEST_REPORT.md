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
