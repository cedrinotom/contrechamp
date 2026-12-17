# Contrechamp v6 : mise à jour pas à pas

Tout est gratuit : plus besoin de clé Anthropic.

Documents :
- **DOCUMENTATION.md** : architecture, services, API, IA gratuites et moteur maison ;
- **RAPPORT-QUALITE.md** : tests et mesures ;
- **TECH-SUIVI.md** : ce qui reste à faire.

## Étape 1 — Envoyer les fichiers sur GitHub (10 min)

1. **Fichiers à la racine**
   - Ouvrez votre dépôt, puis **Add file → Upload files**.
   - Glissez tous les fichiers qui sont à la racine du zip (sans les dossiers), dont les nouveaux `room.js`, `peerjs.min.js`, `qrcode.js` et `import-all.mjs`.
   - Cliquez sur **Commit changes**.
2. **Dossier `api`**
   - Ouvrez le dossier `api` dans le dépôt, puis **Add file → Upload files**.
   - Glissez tout le contenu du dossier `api` du zip, dont les nouveaux `_llm.js`, `_nlu.js`, `_local.js`, `browse.js` et `sample.js`.
   - Cliquez sur **Commit changes**.
3. **Supprimer l'ancien fichier `api/claude.js`** : ouvrez-le dans le dépôt, cliquez sur **…** (en haut à droite) → **Delete file** → **Commit changes**.
4. **Fichier d'import automatique**
   - Dans le dépôt, ouvrez `.github/workflows/catalogue.yml`, puis cliquez sur le crayon (**Edit**).
   - Remplacez tout son contenu par celui du fichier `catalogue.yml` du zip (dossier `.github/workflows`, caché sur Mac : dans le Finder, Cmd+Maj+Point affiche les fichiers cachés).
   - Cliquez sur **Commit changes**.
   - S'il n'existe pas encore : **Add file → Create new file**, tapez exactement `.github/workflows/catalogue.yml`, collez le contenu, puis cliquez sur **Commit changes**.
5. **Dossier `tests`** : facultatif, il ne sert qu'aux vérifications.

Vercel met le site à jour tout seul en une minute environ.

## Étape 2 — Importer toute la base TMDB (5 min de votre temps, puis automatique)

1. **Ajouter votre clé TMDB comme « secret » GitHub** (une seule fois)
   - Dans le dépôt : **Settings → Secrets and variables → Actions → New repository secret**.
   - Name : `TMDB_API_KEY`. Secret : la même clé que dans Vercel.
   - Cliquez sur **Add secret**.
2. **Autoriser l'import à relancer la suite tout seul** (une seule fois)
   - **Settings → Actions → General**, en bas : « Workflow permissions ».
   - Cochez **Read and write permissions**, puis cliquez sur **Save**.
3. **Lancer l'import**
   - Ouvrez l'onglet **Actions → Catalogue Contrechamp → Run workflow** (bouton à droite).
   - Laissez les valeurs proposées (`tout`, `20000`, `3`), puis cliquez sur le bouton vert **Run workflow**.
4. **Laisser tourner**
   - Chaque exécution dure environ 5 heures, publie ce qu'elle a importé (le site se met à jour), puis relance la suivante toute seule.
   - Comptez 1 à 3 jours pour tout parcourir : TMDB recense plus d'un million de films, et chacun doit être vérifié.
   - Vous pouvez fermer votre ordinateur pendant ce temps.
5. **Suivre l'avancement**
   - Ouvrez l'onglet **Actions**, cliquez sur la dernière exécution, puis sur l'étape « Toute la base TMDB » : la ligne `terminé · catalogue étendu : … films` donne le total.
   - Sur le site, la page **Découvrir** affiche, en bas, « Toute la base TMDB » avec le nombre de films.
6. **Ensuite, c'est automatique** : chaque nuit, l'action applique les modifications publiées par TMDB (nouveaux films, affiches, notes, plateformes).

### Ce que « temps réel » veut dire ici
- **Recherche et fiches** : la recherche (Cmd+K) et les fiches interrogent TMDB en direct. Tout film présent chez TMDB, même sorti ce matin, est trouvable et consultable immédiatement.
- **Filtres, Découvrir, recommandations** : ils s'appuient sur une copie locale, rafraîchie chaque nuit avec les modifications de TMDB (pas à la seconde, mais chaque jour).

### Combien de films ?
- **20 000 fiches détaillées** : synopsis, distribution, galerie, mots-clés…
- **La totalité des autres longs-métrages de TMDB qui ont une affiche et au moins 3 votes** : sans doute plusieurs centaines de milliers. Le nombre exact sera connu à la fin de l'import.
- Pour aller encore plus loin, mettez `0` dans « minvotes » au lancement : vous aurez absolument tous les films avec affiche, y compris des films que personne n'a notés.

## Étape 3 (facultative) — Une IA gratuite pour des réponses plus fines

Sans rien faire, le Concierge fonctionne avec le **moteur Contrechamp**, la compréhension maison sans IA. Pour des réponses plus nuancées, ajoutez une ou plusieurs clés gratuites dans **Vercel → Settings → Environment Variables**, puis cliquez sur **Redeploy**.

1. **Google Gemini** (recommandé)
   - Allez sur aistudio.google.com et connectez-vous avec un compte Google.
   - Cliquez sur **Get API key → Create API key**, puis copiez la clé.
   - Dans Vercel, nom : `GEMINI_API_KEY`.
2. **Groq**
   - Allez sur console.groq.com, créez un compte (sans carte bancaire).
   - Ouvrez **API Keys → Create API Key**, puis copiez la clé.
   - Dans Vercel, nom : `GROQ_API_KEY`.
3. **OpenRouter**
   - Allez sur openrouter.ai, puis ouvrez **Keys → Create key**.
   - Dans Vercel, nom : `OPENROUTER_API_KEY`.

Avec ces trois clés, vous disposez d'environ 1 000 à 1 300 demandes gratuites par jour. Une recherche du Concierge en consomme deux. Quand les quotas du jour sont épuisés, le moteur maison prend le relais tout seul.

## Étape 4 — Vérifier
- Ouvrez `https://votre-site.vercel.app/api/film?op=status` : `"tmdb":true`, `"moteur":true`, et `"ia"` liste les IA branchées.
- Sur **Jouer → Quiz → Chacun sur son téléphone**, cliquez sur **Créer la partie** : un QR code s'affiche. Scannez-le avec un téléphone.
