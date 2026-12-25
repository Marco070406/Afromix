# AfroMix

Plateforme de streaming de mixes DJ africains : écoute, profils DJ, booking, événements. Application installable (PWA), en français et en anglais.

En ligne : https://afromix.vercel.app

## Stack

- Next.js 16 (App Router), React, Tailwind CSS v4
- Prisma 7 et PostgreSQL (Neon)
- Fichiers : Vercel Blob (Cloudflare R2 ou S3 possibles, disque local en développement)
- Hébergement : Vercel, région Londres (`lhr1`), à côté de la base

## Démarrage

```bash
npm install
cp .env.example .env.local
npx prisma migrate deploy
npm run dev
```

Le site tourne sur http://localhost:3000. Sans service d'e-mail, les codes de vérification s'affichent dans la console du serveur. Sans stockage distant, les fichiers vont dans `public/uploads/`.

## Commandes

| Commande | Rôle |
| --- | --- |
| `npm run dev` | Serveur de développement |
| `npm run build` | Build de production |
| `npm run lint` | Lint |
| `npm run typecheck` | Vérification des types |
| `npm test` | Tests automatiques |
| `npx prisma migrate deploy` | Applique les migrations |
| `node scripts/use-dev-database.mjs <hôte>` | Branche l'ordinateur sur la base de développement |
| `node scripts/create-admin.mjs` | Crée un compte administrateur |
| `node scripts/seed-database.mjs` | Ajoute les données de démonstration |

## Organisation

- `app/(frontend)` : pages et composants
- `app/(backend)/api/v1` : API
- `services` : logique métier
- `lib` : authentification, stockage, cache, e-mails, validation
- `prisma` : schéma et migrations
- `branding` : logo et vidéos de présentation

## Tests

`npm test` vérifie les parcours essentiels (connexion, envoi d'un mix, écoute, réservation, signalement, suppression de compte) en appelant les vraies routes de l'API. Chaque fichier de `tests/api` utilise une base Postgres en mémoire, construite avec les migrations : ni Neon, ni Vercel Blob, ni la messagerie ne sont touchés.

GitHub lance les types, le lint et les tests à chaque push sur `main` (`.github/workflows/tests.yml`). Un échec n'empêche pas le déploiement Vercel : lancez `npm test` avant de pousser.

## Déploiement

Chaque push sur `main` déclenche un déploiement Vercel. Les migrations ne s'appliquent pas automatiquement : lancez `npx prisma migrate deploy` avant un déploiement qui en dépend.

### Bases de données

Le projet Neon a deux branches : `production` (le site) et `developpement` (une copie, pour les essais). `.env.local` vise `developpement` ; les variables de Vercel visent `production`.

- Brancher un ordinateur sur la copie : `node scripts/use-dev-database.mjs <hôte Neon de la branche>`. Le stockage Vercel Blob est coupé en local en même temps, pour qu'un essai n'efface pas les vrais fichiers.
- `npx prisma migrate deploy` et les scripts agissent donc sur la copie. Pour migrer la production, définissez `DATABASE_URL_UNPOOLED` avec l'adresse de `production` le temps de la commande.
- Repartir de données fraîches : « Reset from parent » sur la branche `developpement`, dans la console Neon.
