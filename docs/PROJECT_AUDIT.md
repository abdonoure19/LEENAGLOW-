# LeenaGlow — Audit du projet (Phase 0)

**Date de l'audit :** 13 décembre 2026
**Périmètre :** inventaire du dossier `D:\lenaglow`, lecture intégrale du cahier de conception v2 (1 298 lignes), lecture intégrale du prototype HTML (983 lignes) et de ses ressources.
> Mise à jour : audit validé par le client le 13/12/2026 ; décisions dans [DECISIONS.md](DECISIONS.md), Phase 1 terminée.

**Aucun fichier fourni n'a été modifié.** Le zip a seulement été extrait, à l'identique, dans `reference/prototype-html/` pour pouvoir l'examiner ; l'archive d'origine est intacte.

---

## 1. Structure actuelle du projet

```
D:\lenaglow\
├── LeenaGlow_Cahier_de_Conception_Complet_v2.md   (42 Ko)  ← RESOURCE A
├── LeenaGlow UGC.zip                               (~760 Ko) ← RESOURCE B (archive d'origine, intacte)
├── reference/prototype-html/                       ← extraction de lecture du zip
│   ├── index.html            81 882 o — prototype one-page complet (HTML + CSS + JS inline)
│   ├── gsap.min.js           72 214 o — GSAP 3.12.5
│   ├── ScrollTrigger.min.js  43 380 o — ScrollTrigger 3.12.5
│   └── og-image.png         580 841 o — image de partage 1200×630
└── docs/                                           ← documents produits par cet audit
```

- Pas de dépôt git, pas de `package.json`, pas de backend, pas de base de données : **le projet n'a pas commencé côté application**.
- Environnement disponible : Node 26.13, npm 11.20, git 2.56, Docker 29.10, Python 3.12. Pas de pnpm ni de client PostgreSQL local (Docker peut fournir PostgreSQL en développement).

## 2. Ressources fournies — inventaire réel

| Ressource attendue (cahier §3.4, §15) | Présente ? | Constat |
|---|---|---|
| Logo officiel SVG | **Non** | Le cahier dit « le logo est livré en SVG ». Aucun fichier SVG n'existe. Le prototype contient une **reconstitution inline** (cercle vert, « L » beige, feuille sauge, étincelle) — ce n'est pas le fichier officiel. |
| Photos de Leena / portrait | Non | Aucune photo. |
| Photos produits / UGC | Non | Tous les visuels du prototype sont des **illustrations SVG vectorielles sans marque** (sérum, pot, rouge à lèvres, pompe, tube, feuilles, gouttes). |
| Vidéos | Non | Aucune vidéo. |
| Logos des 10 marques | Non | Les marques sont affichées en texte. |
| Image de partage | Oui | `og-image.png` 1200×630 : capture du hero du prototype. Qualité correcte, mais elle montre des rendus illustratifs. |
| Polices | Externes | DM Serif Display + Manrope chargées depuis Google Fonts (pas de fichiers locaux). |
| Bibliothèques | Oui | GSAP 3.12.5 + ScrollTrigger (fichiers minifiés locaux). |

## 3. Analyse du prototype HTML

### 3.1 Nature technique
Un seul fichier de ~82 Ko : 12 blocs `<style>` intercalés entre les sections, un sprite SVG de 9 produits illustratifs, et un script inline d'environ 190 lignes. Toutes les données (statistiques, marques, portfolio, FAQ, types de brief) sont **codées en dur dans le JavaScript**. Il n'y a ni build, ni routage, ni serveur.

### 3.2 Sections présentes (dans l'ordre)

| # | Section | Contenu et comportement | Valeur à conserver |
|---|---|---|---|
| 0 | Loader | Écran vert plein 2,4 s avec logo et barre | Faible — retarde l'affichage (LCP). À supprimer ou réduire à un fondu < 0,5 s. |
| 1 | Navigation fixe | Logo, 6 ancres (Services, Unboxing, Portfolio, Marques, Audience, Brief), bouton « Collaborer », menu burger plein écran avec ouverture circulaire, section active soulignée, fond flouté au scroll | Forte — composition et menu mobile très réussis. Les liens doivent être alignés sur le cahier. |
| 2 | Hero | Titre géant « Leena / *Glow* » lettre par lettre, accroche, 2 CTA, téléphone + email, scène de 15 calques (arche, soleil, blob, podium, produits flottants, gouttes) avec parallaxe souris, 3 « pills » de statistiques animées | Forte — c'est la signature visuelle. Le cahier demande en plus un **téléphone** dans la composition. |
| 3 | Bandeau spécialités | Marquee vert : Skincare · Maquillage · Cheveux · Hygiène | Forte. |
| 4 | Services | 4 services en lignes alternées, chacun avec une scène différente (polaroïds, téléphone + voix off avec sous-titres tapés et onde, téléphone + texte à l'écran, renvoi vers l'unboxing) + grille des 4 spécialités | Forte — répond exactement à « pas quatre cartes identiques ». |
| 5 | Unboxing | Section verte épinglée au scroll (desktop) : boîte kraft qui s'ouvre, produits qui montent, 4 étapes qui s'allument | Forte — « présentation spéciale de l'Unboxing » demandée. |
| 6 | Studio 3D | Carrousel rotatif de 5 produits illustratifs (drag, flèches, auto-rotation) + « plan idéal » par produit | Moyenne — **absent du cahier**. Joli, mais illustratif ; la mention « rendus illustratifs » est honnête. Décision à prendre (voir §8). |
| 7 | Portfolio | Fond sombre, filtres par catégorie avec compteurs, rail horizontal scroll-snap de cartes 9:16, tilt 3D au survol, flèches + clavier, barre de progression | Forte pour la mise en page. **Problème de crédibilité** sur le contenu (voir §5). |
| 8 | Marques | 2 rangées de marquee en sens inverse avec les 10 noms en typo serif, + 3 arguments de confiance | Forte visuellement. Pas de lien vers des pages de marque, pas de logos. |
| 9 | Audience | 4 grands chiffres en grille asymétrique, liens vers les comptes, tampon « Chiffres relevés le 13 décembre 2026, non mis à jour en direct » | Forte — la mention honnête est exactement ce que demande le cahier. |
| 10 | Méthode | 4 étapes avec ligne de progression au scroll | Forte. |
| 11 | Brief | Formulaire en 3 étapes (marque, nom, tuiles de type, quantité ±, catégorie, plateforme, date, message) qui génère **en direct** une lettre récapitulative ; envoi WhatsApp (`wa.me?text=`), email (`mailto:`), copie ; brouillon sauvé en `localStorage` | Forte — fonctionnel et élégant. Manque la validation demandée. |
| 12 | FAQ | 5 questions en accordéon `<details>` | Structure bonne ; réponses à valider (voir §5). |
| 13 | Footer / Contact | Titre, téléphone, email, Instagram, TikTok avec boutons « Copier », grand logotype, retour en haut | Forte. |
| 14 | Bouton WhatsApp flottant | Rond vert avec pulsation | Conserver ; vérifier qu'il ne masque rien sur mobile. |

### 3.3 Qualités notables du prototype
- Direction artistique aboutie et cohérente avec la palette officielle (les 5 couleurs sont exactement celles du cahier) et les deux polices.
- `prefers-reduced-motion` respecté : animations désactivées, chiffres finaux et unboxing ouvert affichés directement.
- Mode sombre automatique via `light-dark()` + surcharge `data-theme`.
- Focus visible, cibles ≥ 44 px pour la plupart des boutons, labels de formulaire présents, `aria-pressed` sur les filtres, `aria-live` sur l'aperçu du brief.
- Mise en page mobile réellement pensée (menu plein écran, unboxing non épinglé sur mobile, grilles qui se replient).

### 3.4 Limites techniques du prototype
1. **Données en dur** : `STATS`, la liste `B` des marques, le tableau `R` du portfolio, la FAQ. Contraire au principe central §4.2 du cahier.
2. **Aucune page de collaboration**, aucun routage, aucun backend, aucune authentification.
3. **Injection HTML via `innerHTML`** avec des chaînes de template : sans risque tant que les données sont statiques, mais **dangereux dès que les données viennent d'une base** (XSS). À refaire avec un rendu échappé.
4. CSS fragmenté en 12 blocs, sélecteurs globaux (`form`, `details`, `summary`, `header`, `nav`) qui entreraient en conflit avec un dashboard.
5. Loader de 2,4 s qui bloque la première impression.
6. `og:image` en chemin relatif (les robots WhatsApp/Facebook exigent une URL absolue) ; titre SEO différent de celui du cahier.
7. `light-dark()` exige des navigateurs récents (Chrome 123+, Safari 17.5+, Firefox 120+) : sur un Android/iPhone plus ancien, **toutes les couleurs tombent** (la variable devient invalide). Une solution de repli est nécessaire.
8. Le formulaire est `novalidate` sans aucune validation : on peut envoyer un brief vide.
9. Le marquee des marques est entièrement `aria-hidden` : les noms ne sont accessibles qu'à travers un `aria-label` posé sur un `<div>` sans rôle (souvent ignoré par les lecteurs d'écran).
10. GSAP 3.12.5 est servi depuis des fichiers locaux, sans gestion de version. GSAP est désormais gratuit pour tous usages (y compris commerciaux) depuis la version 3.13 ; il sera installé via npm.

## 4. Analyse du cahier des charges

Le cahier est complet, cohérent et prescriptif sur les règles de crédibilité. Points structurants :

- **Deux espaces, une seule source de données** (§4) : aucune valeur publique ne doit être codée en dur.
- **Pages dynamiques** `/collaborations/<slug>` à partir d'un seul modèle, avec SEO et Open Graph **par marque** (§6, §11.1). Cela impose un **rendu serveur** : les robots de WhatsApp, Instagram et Facebook n'exécutent pas JavaScript.
- **Dashboard `/admin`** simple : statistiques, marques (CRUD + activation + ordre + logo), contenus (CRUD + publication + ordre + miniature + visibilité portfolio), aperçu, paramètres, déconnexion (§7).
- **Sécurité** : mot de passe haché, session sécurisée, contrôle serveur sur chaque opération, aucun mot de passe par défaut dans le dépôt, création du premier compte par procédure documentée (§7.2).
- **Uploads** : validation du type MIME réel, extensions, taille, nom généré, optimisation, aperçu, pas de base64 en base (§7.9).
- **Persistance réelle** : mise en garde explicite contre SQLite sur serverless et contre le disque local éphémère (§10.1).
- **Après une modification, le site public se met à jour sans rebuild** (§9).
- **Règles de crédibilité** (§13) : ne rien inventer (marques, témoignages, vidéos, liens, logos), signaler clairement les placeholders.

## 5. Problèmes de contenu et de crédibilité relevés dans le prototype

Ces points ne sont pas des bugs techniques, mais ils engagent la réputation de Leena et doivent être validés avant la mise en production.

| # | Élément du prototype | Problème | Règle du cahier |
|---|---|---|---|
| C1 | Portfolio : 10 cartes avec URLs `instagram.com/leena_ugc_creator/reel/...` | Les identifiants de Reels, les titres (« Routine teint », « Soin avant lisseur »…), les catégories et les dates n'ont **pas de source dans le cahier**. Je ne peux pas confirmer qu'ils existent ni qu'ils correspondent à ce qui est affiché. | §13.3, §13.6 |
| C2 | Cartes portfolio : icônes cœur / commentaire / envoi, barres de progression de Story, bouton lecture | Imitent l'interface Instagram et suggèrent une lecture intégrée alors que le clic ouvre un lien externe. | §7.8, §13.7 |
| C3 | Cartes portfolio : visuels illustratifs | La note « Miniatures provisoires » existe mais est discrète, en bas de section. | §3.5, §13.8 |
| C4 | Confiance : « Créatrice et maman » | Information personnelle non mentionnée dans le cahier. | §2.2 |
| C5 | Positionnement : « Professeure d'anglais », « Only honest reviews » | Présents dans le cahier, **absents** du prototype. | §2.2 |
| C6 | Méthode : « une série de retouches incluse » ; FAQ : « quelques jours après réception », « envoyé à mon adresse en Algérie » ; Services : « Script inclus », « Sous-titres », « darija ou français » | Conditions commerciales et promesses non validées par Leena. | §5.9 |
| C7 | Audience : date « 13 décembre 2026 » en dur | Doit venir de la base (`updated_at`). | §2.1, §7.5 |
| C8 | Hero : point vert « Disponible pour collaborations » | Statut affiché en permanence ; à rendre modifiable ou à valider. | §13 (esprit) |
| C9 | Logo | Reconstitution, pas le fichier officiel. | §3.4 |

## 6. Fonctionnalités nécessaires (synthèse)

Détail ligne par ligne dans [FEATURE_MATRIX.md](FEATURE_MATRIX.md). En résumé :

- **Réutilisable tel quel ou presque** : direction artistique, palette, typographies, hero, marquee, services, unboxing, méthode, brief (logique de génération), FAQ (structure), footer, bouton WhatsApp, menu mobile, gestion du mouvement réduit.
- **À refaire sur données dynamiques** : statistiques (hero + audience), marques, portfolio, date de mise à jour.
- **Entièrement à créer** : section « À propos / Leena », vue Collaborations, pages `/collaborations/<slug>`, backend, base de données, stockage des médias, authentification, tout le dashboard, SEO par page, sitemap, tests.

## 7. Risques techniques

| Risque | Impact | Mesure proposée |
|---|---|---|
| Hébergement gratuit « hobby » interdit à l'usage commercial (c'est le cas de Vercel Hobby) | Non-conformité aux conditions d'utilisation pour un site professionnel client | Choisir un plan compatible (Vercel Pro ~20 $/mois) ou Netlify (offre gratuite autorisant l'usage commercial). **Décision client.** |
| Base gratuite mise en pause après inactivité (Supabase Free : pause après 7 jours sans activité) | Site public en erreur | Préférer une base serverless qui se réveille seule (Neon), ou un plan payant. Le site affiche de toute façon les dernières données mises en cache. |
| Disque éphémère en serverless | Perte des images uploadées | Stockage objet S3-compatible (Cloudflare R2 ou équivalent). |
| Contenus Instagram non intégrables (Stories, Highlights) | Promesse non tenue | Cartes miniature + lien externe, jamais de lecteur simulé. |
| Miniatures Instagram/TikTok non récupérables automatiquement de façon fiable | Cartes sans image | Upload manuel par Leena + placeholder typographique élégant par défaut. |
| `light-dark()` non supporté sur appareils anciens | Site sans couleurs | Variables classiques + `@media (prefers-color-scheme: dark)`. |
| Absence de vrais médias au lancement | Site qui paraît vide ou trompeur | États vides soignés ; placeholders étiquetés « Visuel provisoire » ; aucune collaboration inventée. |
| Compte admin unique | Perte d'accès | Procédure CLI de réinitialisation du mot de passe documentée. |
| Fichier de logo officiel manquant | Identité approximative | Utiliser temporairement la reconstitution du prototype, isolée dans un seul composant pour un remplacement en un fichier. |

## 8. Questions et décisions nécessitant votre accord

**Bloquantes pour la mise en production (pas pour le développement) :**

1. **Hébergement et coût** — Vercel Pro (~20 $/mois, meilleure intégration Next.js) ou Netlify (gratuit pour usage commercial dans ses limites). Recommandation dans [TECHNICAL_ARCHITECTURE.md](TECHNICAL_ARCHITECTURE.md).
2. **Base de données et stockage** — Neon (PostgreSQL) + Cloudflare R2 (images), ou Supabase pour les deux. Création des comptes au nom du client ou au vôtre ?
3. **Nom de domaine** — existe-t-il déjà ? Nécessaire pour les URLs Open Graph absolues et le sitemap.

**Contenu à faire valider par Leena (non bloquant : le développement avance avec des placeholders identifiés) :**

4. Les 10 URLs de Reels présentes dans le prototype sont-elles réelles et correctement titrées / catégorisées ? Si oui, je les importe comme contenus initiaux en **brouillon** (non publiés) pour qu'elle les vérifie puis les publie ; sinon je ne les importe pas.
5. Textes à valider : FAQ, méthode, « Créatrice et maman », promesses commerciales (retouches, délais, langues, script, sous-titres), affichage de « Professeure d'anglais ».
6. Fichier SVG officiel du logo, logos des marques avec accord d'affichage, photos et miniatures.

**Choix de conception sur lesquels je propose une option par défaut :**

7. **Section « Studio 3D »** (absente du cahier) : je propose de la **retirer** de la version 1 — elle met en scène des produits fictifs, n'apporte pas d'information sur Leena et alourdit la page. Alternative : la garder telle quelle avec sa mention « rendus illustratifs ».
8. **Loader** : remplacé par une entrée animée du hero sans écran bloquant.
9. **Langue** : français uniquement en v1 (arabe/anglais en phase 2, conformément au §12).

## 9. Conclusion

Le prototype est une **excellente maquette visuelle** et une **base technique inexistante** : c'est exactement ce que le cahier décrit (« ne pas confondre la maquette HTML et une application fonctionnelle »). La bonne stratégie est donc de **porter fidèlement la direction artistique et les interactions du prototype dans une vraie application rendue côté serveur**, de brancher chaque donnée publique sur la base, et d'ajouter ce qui manque (À propos, collaborations, dashboard, sécurité). Les détails sont dans les trois documents suivants :

- [FEATURE_MATRIX.md](FEATURE_MATRIX.md)
- [TECHNICAL_ARCHITECTURE.md](TECHNICAL_ARCHITECTURE.md)
- [IMPLEMENTATION_PLAN.md](IMPLEMENTATION_PLAN.md)
