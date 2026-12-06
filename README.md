# QSL Facile ✳

Studio de création graphique en ligne : cartes QSL, publications pour les réseaux sociaux, affiches, présentations, cartes de visite…

Créé par **14SD006 Bruno** · [bruno312design@gmail.com](mailto:bruno312design@gmail.com)

## Fonctionnalités

- Tableau de bord : formats prédéfinis, dimensions personnalisées, bibliothèque de modèles et projets récents
- Éditeur : textes, formes, symboles, photos, import d’images avec compression automatique, arrière-plans (couleurs, dégradés, photos)
- Calques : ordre, verrouillage et masquage ; déplacement et redimensionnement ; annuler/rétablir ; raccourcis clavier
- Outil **QSL radio** : indicatif, fiche de liaison (contact, date, fréquence, mode, report)
- Sauvegarde automatique dans PostgreSQL, partage par lien, export PNG, JPG, PDF et SVG

**Technologies :** Next.js 16 (App Router), React 19, PostgreSQL (Neon), Drizzle ORM, Tailwind CSS 4

---

## 🚀 Déployer sur Vercel avec Neon

### Ce qui est déjà prêt

| Fichier | Rôle |
| --- | --- |
| `vercel.json` | Lance la migration de la base avant `next build`, avec la région Francfort (`fra1`) et Fluid compute |
| `scripts/migrate.mjs` | Crée la table `projects` et peut être relancé sans risque |
| `src/db/index.ts` | Connexion `pg` optimisée pour Neon, pool réduit et `attachDatabasePool` |
| `.env.example` | Modèle des variables d’environnement |
| `.gitignore` | Exclut `node_modules`, `.next` et les fichiers `.env` |

### Étape 1 — Mettre le code sur GitHub

1. Récupérez le code du projet (export du projet ou archive `qsl-facile-vercel.zip`), puis décompressez-le.
2. Créez un dépôt vide sur [github.com/new](https://github.com/new).
3. Envoyez les fichiers, avec Git :

```bash
git init
git add .
git commit -m "QSL Facile"
git branch -M main
git remote add origin https://github.com/VOTRE-COMPTE/qsl-facile.git
git push -u origin main
```

Vous pouvez aussi utiliser « Add file → Upload files » sur GitHub, sans envoyer `node_modules` ni `.next`. Sur macOS, affichez les fichiers cachés avec `Cmd + Maj + .` pour inclure `.gitignore`.

### Étape 2 — Importer le projet dans Vercel

1. Ouvrez [vercel.com/new](https://vercel.com/new) et importez le dépôt GitHub.
2. Next.js est détecté automatiquement, et la commande de build définie dans `vercel.json` est utilisée.
3. Cliquez sur **Deploy**.

Si aucune base n’est encore connectée, la migration est ignorée : le site se déploie, mais l’enregistrement des projets ne fonctionne qu’après l’étape 3.

### Étape 3 — Créer la base Neon

**Option A — recommandée : intégration Vercel**

1. Dans votre projet Vercel, ouvrez **Storage → Create Database → Neon**.
2. Choisissez la région **Frankfurt — AWS eu-central-1**, proche de la région `fra1` des fonctions.
3. Connectez la base au projet pour Production, Preview et Development. Les variables `DATABASE_URL`, `DATABASE_URL_UNPOOLED`, etc. sont ajoutées automatiquement.

**Option B — compte Neon séparé**

1. Sur [console.neon.tech](https://console.neon.tech), créez un projet dans la région **AWS Europe Central 1 (Frankfurt)**.
2. Cliquez sur **Connect**, puis copiez la chaîne **Pooled connection** (l’hôte contient `-pooler`).
3. Dans Vercel, ouvrez **Settings → Environment Variables** et ajoutez `DATABASE_URL` avec cette chaîne. Vous pouvez aussi ajouter `DATABASE_URL_UNPOOLED` avec la chaîne directe.

### Étape 4 — Redéployer

Ouvrez **Deployments**, puis choisissez **⋯ → Redeploy**. Le journal de build doit afficher :

```
✅ [QSL Facile] Base de données prête : table "projects" OK
```

### Étape 5 — Vérifier

Ouvrez `https://votre-projet.vercel.app/api/health`. La réponse doit être :

```json
{ "ok": true, "database": "connected", "projectsTable": true }
```

### Alternative : déployer avec Vercel CLI

```bash
npm i -g vercel
vercel login
vercel link          # associe le dossier à un projet Vercel
vercel env pull      # récupère les variables Neon dans .env.local
vercel --prod        # déploie en production
```

---

## Variables d’environnement

| Variable | Obligatoire | Description |
| --- | --- | --- |
| `DATABASE_URL` | Oui | Chaîne Neon **poolée**, utilisée par l’application (`POSTGRES_URL` est accepté en secours) |
| `DATABASE_URL_UNPOOLED` | Non | Chaîne Neon directe, utilisée en priorité par la migration |

## Développement local

```bash
npm install
cp .env.example .env.local   # indiquez votre URL Neon ou PostgreSQL locale
node scripts/migrate.mjs     # crée la table des projets
npm run dev                  # http://localhost:3000
```

## Dépannage

| Message | Solution |
| --- | --- |
| « La base de données n’est pas configurée » | Connectez Neon ou ajoutez `DATABASE_URL`, puis redéployez. |
| « La table des projets n’existe pas encore » | Redéployez, ou lancez `node scripts/migrate.mjs` avec l’URL Neon dans `.env.local`. |
| Build : « DATABASE_URL pointe vers une base locale » | Remplacez l’URL `localhost` par la chaîne Neon dans Vercel. |
| « Ce design est trop lourd » | Un design est limité à 4 Mo, car Vercel limite chaque requête à 4,5 Mo. Retirez ou remplacez des images importées. |
| Application lente | Les régions de Neon et de Vercel doivent être proches. Modifiez `regions` dans `vercel.json`, par exemple `iad1` pour une base en `us-east-1`. |

## Bon à savoir

- Il n’y a pas de compte utilisateur. Les projets sont associés au navigateur grâce à un identifiant de studio enregistré localement.
- Toute personne qui possède le lien de partage d’un design peut le consulter et le modifier.
- Photos de démonstration : [Pexels](https://www.pexels.com).

---

QSL Facile © 14SD006 Bruno · 73 & Good DX !
