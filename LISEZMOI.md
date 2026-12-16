# Contrechamp : mettre le vrai site en ligne

Ce dossier contient la version « vrai site » de Contrechamp. Par rapport au prototype hébergé sur Claude, elle apporte :

- **les vraies affiches**, avec une direction artistique qui reprend leurs couleurs ;
- **les notes en direct** : IMDb, Rotten Tomatoes, Metacritic (via OMDb), AlloCiné presse et spectateurs, moyenne Letterboxd ;
- **les plateformes en France** (abonnement, gratuit, location et achat), mises à jour en continu (données JustWatch via TMDB) ;
- **la connexion Letterboxd par simple pseudo** : chacun tape son pseudo et tout s'adapte ;
- le Critique, les parcours, les quiz (solo et sur un seul écran) et le mode soirée, comme dans le prototype.

Comptez environ 30 minutes la première fois. Aucune ligne de code à écrire.

---

## Étape 1 : créer les comptes et récupérer les clés

Gardez un bloc-notes ouvert pour y coller les clés au fur et à mesure.

| Service | À quoi il sert | Prix | Où récupérer la clé |
|---|---|---|---|
| **GitHub** | Héberger le code | Gratuit | Créez simplement un compte sur github.com |
| **Vercel** | Mettre le site en ligne | Gratuit (usage personnel) | Créez un compte sur vercel.com avec « Continue with GitHub » |
| **TMDB** | Affiches, résumés, durées, plateformes en France | Gratuit (usage non commercial) | themoviedb.org → créez un compte → avatar → **Paramètres** → **API** → demandez une clé « Developer ». Copiez la **Clé d'API** |
| **OMDb** | Notes IMDb, Rotten Tomatoes, Metacritic | Gratuit (1 000 requêtes par jour) | omdbapi.com → **API Key** → choisissez **FREE** → la clé arrive par e-mail ; cliquez sur le lien d'activation |
| **Anthropic** | Le Critique (résumés, quiz, débats, conversation) | Payant à l'usage | console.anthropic.com → créez un compte → ajoutez un peu de crédit dans **Billing** → **API Keys** → **Create Key** |

> Conseil : dans la console Anthropic, fixez une **limite de dépense mensuelle** (Settings → Limits). Ainsi la facture ne peut jamais dépasser ce que vous avez décidé.

## Étape 2 : mettre le code sur GitHub

1. Décompressez le fichier `contrechamp-site.zip` sur votre ordinateur.
2. Sur github.com, cliquez sur **+** (en haut à droite) → **New repository**.
3. Nom : `contrechamp`. Laissez **Private** si vous préférez. Cliquez sur **Create repository**.
4. Sur la page qui s'affiche, cliquez sur le lien **uploading an existing file**.
5. Ouvrez le dossier décompressé et **glissez tout son contenu** dans la page : les dossiers `api`, `data`, `js` et les fichiers `index.html`, `package.json`, `vercel.json`, `LISEZMOI.md`. Glissez bien le **contenu** du dossier, pas le dossier lui-même.
6. Attendez la fin de l'envoi, puis cliquez sur **Commit changes**.

## Étape 3 : déployer sur Vercel

1. Sur vercel.com, cliquez sur **Add New…** → **Project**.
2. Dans la liste de vos dépôts GitHub, trouvez `contrechamp` et cliquez sur **Import**. Si le dépôt n'apparaît pas, cliquez sur **Adjust GitHub App Permissions** et autorisez-le.
3. Ne changez aucun réglage. Ouvrez simplement **Environment Variables** et ajoutez ces trois lignes (nom à gauche, clé à droite) :
   - `ANTHROPIC_API_KEY` → votre clé Anthropic
   - `TMDB_API_KEY` → votre clé TMDB
   - `OMDB_API_KEY` → votre clé OMDb
4. Cliquez sur **Deploy**. Une minute plus tard, Vercel vous donne l'adresse du site, du type `contrechamp-xxxx.vercel.app`.

Le site fonctionne déjà. À ce stade, chaque profil reste dans le navigateur de la personne. L'étape 4 permet aux amis de se voir entre eux, pour le mode soirée.

## Étape 4 : partager les profils entre amis (stockage gratuit)

1. Dans votre projet Vercel, ouvrez l'onglet **Storage**.
2. Cliquez sur **Create Database** (ou **Browse Marketplace**), choisissez **Upstash** → **Upstash for Redis**, puis l'offre gratuite.
3. Quand Vercel le propose, **connectez la base au projet** `contrechamp`. Les variables nécessaires sont ajoutées automatiquement.
4. Allez dans l'onglet **Deployments**, cliquez sur les **…** du dernier déploiement → **Redeploy**.

Désormais, quand un ami connecte son Letterboxd sur le site, il apparaît dans **Soirée → Qui est là ?** pour tout le monde.

## Étape 5 : utiliser Contrechamp

- Envoyez l'adresse du site à vos amis.
- Chacun va dans **Profil**, tape son **pseudo Letterboxd** et clique sur **Connecter**. Le profil Letterboxd doit être public. Pour actualiser, il suffit de recliquer.
- Pour un historique garanti complet (journal, coups de cœur, très gros profils), l'export `.zip` de Letterboxd marche toujours : Letterboxd → Settings → Import & Export → **Export your data**, puis déposez le fichier dans Profil.
- Sur téléphone, dans le navigateur, faites **Partager → Sur l'écran d'accueil** : Contrechamp s'ouvre alors comme une application.

## Bon à savoir

- **Letterboxd et AlloCiné n'ont pas d'API publique.** Le site lit leurs pages publiques comme le ferait un navigateur. C'est fiable aujourd'hui, mais si l'un d'eux change son site, cette partie peut cesser de marcher. Dans ce cas : l'export `.zip` reste disponible pour Letterboxd, et les autres notes (IMDb, Rotten Tomatoes, Metacritic) continuent de s'afficher. Cette lecture de pages est faite pour un usage entre amis, pas pour une application publique à grande échelle.
- **Le quiz en direct sur téléphones** (avec un code de partie) n'existe que dans la version hébergée sur Claude, qui fournit le temps réel. Sur ce site, le quiz se joue en solo ou sur un seul écran.
- **Coûts** : Vercel, TMDB, OMDb et Upstash restent gratuits pour un usage entre amis. Seul le Critique (Anthropic) est facturé à l'usage. Les fiches qu'il rédige sont mémorisées et partagées : chaque film ne coûte qu'une fois.
- **Changer de modèle** : par défaut, le Critique utilise Claude Sonnet, et Claude Haiku pour les petites tâches. Pour en changer, ajoutez dans Vercel la variable `CLAUDE_MODEL` (par exemple `claude-opus-5-5`), puis faites un Redeploy.

## Si quelque chose ne marche pas

| Symptôme | Cause probable | Solution |
|---|---|---|
| « Le Critique n'est pas branché » | Clé Anthropic absente ou mal copiée | Vérifiez `ANTHROPIC_API_KEY` dans Settings → Environment Variables, puis Redeploy |
| Notes toutes vides, pas d'affiche | Clé TMDB absente, ou e-mail OMDb pas activé | Vérifiez `TMDB_API_KEY` et `OMDB_API_KEY`, puis Redeploy |
| « Letterboxd refuse la lecture » | Profil privé, ou Letterboxd bloque la lecture | Utilisez l'export `.zip` |
| Les amis ne se voient pas en soirée | Stockage pas connecté | Refaites l'étape 4, puis Redeploy |
| Toute modification de variable est ignorée | Le site n'a pas été redéployé | Deployments → … → Redeploy |
