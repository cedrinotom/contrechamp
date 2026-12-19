# Contrechamp v7 : mise à jour pas à pas

Nouveautés : Soirée refaite (plus de 2 500 envies et no-go, chacun sur son téléphone, vote par balayage), Jeux simplifiés, vraies affiches partout, fin expliquée en deux touchers, palmarès, 106 grands cinéastes, option pour élargir la base. Le détail est dans **DIAGNOSTIC.md**.

Toujours gratuit, sans nouvelle clé.

## Étape 1 — Envoyer les fichiers sur GitHub (10 min)

1. **Fichiers à la racine**
   - Ouvrez votre dépôt `contrechamp`, puis **Add file → Upload files**.
   - Glissez **tous les fichiers à la racine du zip** (pas les dossiers). Les fichiers qui existent déjà sont remplacés, c'est voulu.
   - Nouveaux fichiers parmi eux : `soiree.js`, `palmares.js`, `build-extras.mjs`, `import-awards.mjs`, `etiquettes.tsv`, `fins.json`, `cineastes.json`, `DIAGNOSTIC.md`.
   - Cliquez sur **Commit changes**.
2. **Dossier `api`**
   - Ouvrez le dossier `api` du dépôt, puis **Add file → Upload files**.
   - Glissez le fichier `wiki.js` (dossier `api` du zip).
   - Cliquez sur **Commit changes**.
3. **Fichier du robot d'import**
   - Ouvrez `.github/workflows/catalogue.yml` dans le dépôt et cliquez sur le crayon (**Edit**).
   - Remplacez tout son contenu par celui du `catalogue.yml` du zip (dossier `.github/workflows`, caché sur Mac : dans le Finder, Cmd + Maj + Point affiche les fichiers cachés).
   - Cliquez sur **Commit changes**.

Vercel met le site à jour tout seul en une minute environ.

## Étape 2 — Fabriquer les étiquettes de la Soirée, les affiches rapides et le palmarès (2 min, puis 10 à 30 min automatiques)

1. Onglet **Actions → Catalogue Contrechamp → Run workflow**.
2. Dans le champ **mode**, remplacez `tout` par `annexes`. Laissez le reste tel quel.
3. Cliquez sur le bouton vert **Run workflow**.

Quand la ligne devient verte, le site dispose de 4 nouveaux fichiers dans `data/cat/x` :
- `tags.json` et `ft.json` : les étiquettes de la Soirée ;
- `legacy.json` : les affiches immédiates ;
- `awards.json` : le palmarès.

Ensuite, ils sont refaits automatiquement chaque nuit.

Si une importation complète est déjà en cours, lancez quand même : le robot attend son tour.

## Étape 3 (facultative) — Ajouter environ 100 000 films

1. **Actions → Catalogue Contrechamp → Run workflow**.
2. Laissez **mode** sur `tout`.
3. Dans **elargir**, écrivez `oui`.
4. Cliquez sur **Run workflow**.

Le robot revérifie une seule fois tous les films écartés jusqu'ici. Il garde ceux qui ont une affiche et une durée d'au moins 40 minutes, ou une durée inconnue, même sans vote. Cela prend plusieurs heures, avec une publication toutes les 30 minutes et des relances automatiques. Vous n'avez rien à surveiller.

Pour avoir **plus de fiches détaillées** (synopsis, distribution, mots-clés pour la Soirée), lancez une autre fois avec **target** à `40000` au lieu de `20000`.

## Vérifier que tout marche

- **Soirée** : le sélecteur propose des familles (Humeurs, Genres, Thèmes, Lieux…) et la recherche trouve par exemple « huis clos » ou « Spielberg ». Si seules les humeurs et les genres apparaissent, l'étape 2 n'est pas encore terminée.
- **Soirée sur téléphones** : touchez « Chacun sur son téléphone », puis scannez le QR code avec un téléphone.
- **Jouer** : la page commence par « 1. Comment jouez-vous ? ».
- **Fiche d'Inception** : une section « La fin » avec le bouton à toucher deux fois.
- **Fiche du Parrain** (après l'étape 2) : une section « Palmarès ».
- **Les Univers** : la rangée « Les grands cinéastes ».

Rappel : regardez toujours le site à son adresse principale (contrechamp-t8x9.vercel.app), pas une ancienne prévisualisation Vercel.
