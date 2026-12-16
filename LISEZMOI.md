# Contrechamp : mettre le site en ligne ou le mettre à jour

Contrechamp est un site statique accompagné de quelques fonctions serveur (dossier `api`). Il s'héberge gratuitement sur Vercel, à partir d'un dépôt GitHub.

## Contenu du dossier

- **Pages et scripts** : `index.html`, `site.js`, `core.js`, `engine.js`, `views.js`, `home.js`, `univers.js`, `film.js`, `me.js`, `games.js`, `play.js`, `boot.js`.
- **Données** : `catalog.csv` (le catalogue), `meta.csv` (profils émotionnels), `content.json` (parcours, quiz, débats), `jeux.json` (contenus des jeux et des Univers).
- **Fonctions serveur**, dans le dossier `api` : `claude.js`, `film.js`, `letterboxd.js`, `store.js`.
- **Divers** : `package.json`, `LISEZMOI.md`, `SUIVI.md` (état d'avancement détaillé).

## Mettre à jour un site déjà en ligne

1. Sur GitHub, ouvrez votre dépôt Contrechamp.
2. Cliquez sur **Add file → Upload files**.
3. Glissez **tous les fichiers** du dossier, sauf le dossier `api`, puis validez avec **Commit changes**. Les fichiers existants sont remplacés.
4. Ouvrez le dossier `api` du dépôt, puis refaites **Add file → Upload files** avec les 4 fichiers du dossier `api` du zip, et validez.
5. Facultatif : supprimez l'ancien `reseau.js`. Il n'est plus utilisé.
6. Vercel redéploie tout seul en une minute environ.

## Première mise en ligne

1. Créez un dépôt sur GitHub et envoyez les fichiers comme ci-dessus.
2. Sur vercel.com, choisissez **Add New → Project**, importez le dépôt, puis **Deploy**.
3. Dans **Settings → Environment Variables**, ajoutez les clés, puis lancez **Redeploy** :

| Variable | Où l'obtenir | Utilité |
|---|---|---|
| `TMDB_API_KEY` | themoviedb.org → Paramètres → API | Affiches, photos, synopsis, distribution, plateformes, jeux visuels |
| `OMDB_API_KEY` | omdbapi.com (gratuit, activation par e-mail) | Notes IMDb, Rotten Tomatoes, Metacritic |
| `ANTHROPIC_API_KEY` | console.anthropic.com | Le Critique (facultatif : le site fonctionne sans) |
| `UPSTASH_REDIS_REST_URL` et `UPSTASH_REDIS_REST_TOKEN` | Vercel → Storage → Upstash (gratuit) | Profils partagés entre amis, limite d'usage de l'IA |

Les clés se collent uniquement dans Vercel, jamais dans les fichiers ni sur GitHub.

## Vérifier que tout marche

Ouvrez `https://votre-site.vercel.app/api/film?op=status`. Chaque service configuré doit répondre `true`.

## En cas de problème

| Ce que vous voyez | Cause probable | Solution |
|---|---|---|
| Pas d'affiches, jeux visuels absents | Clé TMDB absente | Ajoutez `TMDB_API_KEY`, puis Redeploy |
| Notes vides | Clé OMDb absente ou e-mail non activé | Vérifiez `OMDB_API_KEY` |
| Le Critique n'apparaît pas | Pas de clé Anthropic : c'est normal | Ajoutez `ANTHROPIC_API_KEY` si vous le voulez |
| « Trop de demandes » | Limite d'usage de l'IA atteinte | Patientez une heure, ou réglez `AI_LIMIT_PER_HOUR` |
