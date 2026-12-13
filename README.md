# LeenaGlow

Site vitrine UGC beauté de Leena, avec pages de collaborations par marque et dashboard d'administration privé.

- Cahier de conception : [LeenaGlow_Cahier_de_Conception_Complet_v2.md](LeenaGlow_Cahier_de_Conception_Complet_v2.md)
- Prototype visuel d'origine (non modifié) : [`LeenaGlow UGC.zip`](LeenaGlow%20UGC.zip), extrait dans [reference/prototype-html/](reference/prototype-html/)
- Documentation : [docs/](docs/) — audit, matrice, architecture, plan, décisions, tests, contenus à valider

**État : Phases 1 à 4 réalisées** (fondations, site public, pages de collaboration, authentification et socle du dashboard `/admin`). La Phase 5 (CRUD statistiques, marques, contenus, médias, paramètres) reste à faire. Rien n'est déployé.

## Stack

Next.js 16 (App Router, Cache Components) · React 19 · TypeScript 6 (strict) · PostgreSQL · Drizzle ORM · Zod 4 · Vitest.
Détails et justifications : [docs/TECHNICAL_ARCHITECTURE.md](docs/TECHNICAL_ARCHITECTURE.md).

## Prérequis

- Node.js ≥ 20.9 (testé avec Node 26.13) et npm.
- **Pas de Docker ni d'installation PostgreSQL nécessaire en développement** : la base locale est PGlite (PostgreSQL 17 compilé en WebAssembly), lancée par `npm run db:dev`.
- Optionnel : un vrai PostgreSQL local ou distant, en renseignant `DATABASE_URL`.

## Installation

```powershell
npm install
Copy-Item .env.example .env
```

> npm 11 bloque par défaut les scripts d'installation d'`esbuild` ; ils ne sont pas nécessaires (le binaire est fourni par un paquet de plateforme). Ne pas les autoriser sans raison.

## Développement

Dans un premier terminal, la base (laisser tourner) :

```powershell
npm run db:dev
```

Dans un second terminal, la première fois puis après chaque nouvelle migration :

```powershell
npm run db:setup
```

Puis le site :

```powershell
npm run dev
```

Le site est sur http://localhost:3000 et l'état de la base sur http://localhost:3000/api/health.

Les données de développement sont dans `./.data/pglite` (ignoré par git). Pour repartir de zéro : arrêter `db:dev`, supprimer `.data/`, relancer `db:dev` puis `db:setup`.

## Commandes

| Commande | Rôle |
|---|---|
| `npm run dev` | Serveur de développement |
| `npm run build` / `npm start` | Build et serveur de production (la base doit être joignable pendant le build : la page d'accueil est pré-rendue avec ses données) |
| `npm run check` | Typecheck + lint + tests |
| `npm test` | Tests unitaires et d'intégration (Vitest ; l'intégration utilise une base PGlite en mémoire, sans serveur) |
| `npm run db:dev` | Base PGlite locale, port 5433 |
| `npm run db:generate` | Génère une migration SQL après modification de `src/lib/db/schema.ts` |
| `npm run db:migrate` | Applique les migrations |
| `npm run db:seed` | Données initiales du cahier (idempotent : ne recrée rien, n'écrase rien) |
| `npm run db:setup` | `db:migrate` puis `db:seed` |
| `npm run admin:create` | Crée un compte administrateur dans le terminal (mot de passe masqué, ≥ 12 caractères) |
| `npm run admin:reset-password` | Réinitialise le mot de passe d'un compte et révoque ses sessions actives |
| `npm run test:e2e` | Tests de bout en bout Playwright + axe (Edge installé requis ; base éphémère et build `.next-e2e` séparés, ~3-4 min) |

## Variables d'environnement

Voir [.env.example](.env.example). Elles sont validées au démarrage ([src/lib/env.ts](src/lib/env.ts)) ; une variable manquante ou invalide arrête l'application avec un message clair, sans jamais afficher de valeur.

## Organisation

```
src/app/(public)/    accueil, /collaborations, /collaborations/[slug] (+ image de partage), cadre public
src/app/             erreurs, /api/health, sitemap.xml, robots.txt
src/proxy.ts         vrai 404 pour les marques inconnues ou inactives
src/components/public/  sections du site (une par fichier + module CSS) ; collaborations/ : pages marque
src/components/ui/   composants partagés (Logo provisoire)
src/content/         textes éditoriaux de l'accueil (à faire valider)
src/lib/db/          schéma, client, seed, requêtes publiques
src/lib/validation/  schémas Zod (statistiques, marques, contenus, paramètres)
src/lib/             env, erreurs, format, slug, domaine, cache
src/styles/          tokens et styles globaux repris du prototype
assets/fonts/        polices (OFL) des images de partage
drizzle/             migrations SQL versionnées
scripts/             migrate, seed, données et serveur e2e
tests/               unit/, integration/, e2e/
```

## Déploiement

Non effectué. Aucun compte externe n'a été créé. Voir la Phase 7 de [docs/IMPLEMENTATION_PLAN.md](docs/IMPLEMENTATION_PLAN.md).
