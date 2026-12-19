# Contrechamp — documentation (v6, 100 % gratuite)

## 1. Architecture

| Couche | Fichiers | Rôle |
|---|---|---|
| **Pages** | `index.html` et scripts à la racine | Interface, sans étape de compilation |
| **3D** | `scene.js` (construit depuis `scene-src.js`, three.js) | Chargé à la demande |
| **Jeu sur téléphones** | `room.js`, `peerjs.min.js`, `qrcode.js` | Salons, QR code, connexion directe entre appareils |
| **Serveur** | `api/*.js` (fonctions Vercel) ; `api/_*.js` = bibliothèques internes | TMDB, OMDb, intelligence, recherche, parcours du catalogue |
| **Catalogue détaillé** | `data/cat/index.json`, `data/cat/d/*.json`, `text.json`… (produits par `import-catalog.mjs`) | 20 000 fiches riches (synopsis, distribution, galerie, mots-clés, plateformes) |
| **Catalogue étendu** | `data/cat/ext/*.json` (produits par `import-all.mjs`) | Tous les autres longs-métrages de TMDB avec affiche : titre, année, genres, pays, langue, durée, note |
| **Base relationnelle** (préparée, non active) | `db-schema.sql` | PostgreSQL / Supabase, pour plus tard |

## 2. Intelligence : IA gratuites + moteur maison

### Le moteur Contrechamp (sans IA, toujours disponible)
Il est écrit dans `api/_nlu.js` et `api/_local.js`. Il ne coûte rien et ne dépend d'aucun service.

- **Compréhension**
  - Un lexique français du cinéma : plus de 1 100 expressions et variantes (genres, émotions, thèmes, esthétiques, contextes, plateformes, pays, langues).
  - La portée des négations : « sans », « pas de », « ni… ni », « rien de », « oublie ».
  - La tolérance aux fautes : « flim », « trhiller », « interstelar ».
  - Les durées (« j'ai 1h30 », « moins de deux heures »), les époques (« années 80 », « des 90s ») et l'âge des enfants.
  - La reconnaissance des titres et des personnes de la base (« comme Nocturnal Animals », « avec Di Caprio », « dans l'esprit de Wes Anderson mais pas de Wes Anderson »).
  - Les commandes de conversation : « plus récent », « moins violent », « remplace le premier », « j'ai déjà vu les trois », « quelque chose comme le deuxième », « oublie Netflix ».
- **Choix et justifications**
  - Trois rôles : l'évident, la pépite et le pari.
  - Chaque phrase de justification s'appuie sur un fait de la fiche : genre, réalisation, mots-clés TMDB, durée, année, votes, lien avec la référence.
  - Un seul point de vigilance par film : violence estimée, longueur, rythme ou version originale.
- **Honnêteté**
  - Quand il ne comprend pas, il pose une question.
  - Les ambiances de la plupart des films sont des estimations automatiques, et c'est écrit à l'écran.

### Les IA gratuites (facultatives)

| Fournisseur | Variable | Modèles essayés (modifiables) | Quota gratuit (décembre 2026) |
|---|---|---|---|
| Google Gemini | `GEMINI_API_KEY` | gemini-3.5-flash-lite, gemini-3.1-flash-lite, gemini-3.8-flash, gemini-3.6-flash | Environ 500 demandes par jour pour chaque modèle « Flash-Lite », environ 20 pour les autres ; détail dans AI Studio |
| Groq | `GROQ_API_KEY` | openai/gpt-oss-120b, qwen/qwen3.8-27b, openai/gpt-oss-20b | Environ 100 demandes par jour et par modèle, sans carte bancaire |
| OpenRouter | `OPENROUTER_API_KEY` | openrouter/free (routeur des modèles gratuits) | 50 demandes par jour |
| Autre service compatible OpenAI | `LLM_BASE_URL`, `LLM_API_KEY`, `LLM_MODEL` | Au choix | Selon le service |

**Fonctionnement** (`api/_llm.js`)
- Les modèles sont essayés dans l'ordre du tableau.
- Une erreur 429 (quota du jour atteint) met le modèle de côté 15 minutes, et le suivant prend le relais.
- Un modèle inconnu ou retiré (404) est écarté pendant 6 heures.
- Si plus aucun modèle ne répond, le moteur maison répond.

**Sécurité de l'IA**
- Ce que l'IA comprend est **fusionné** avec ce que le moteur maison a détecté : une exclusion repérée par le moteur (genre, durée, pays, personne) n'est jamais perdue, même si l'IA l'a oubliée.
- L'IA ne choisit que parmi des films réels de la base, désignés par leur numéro.
- Tout titre qu'elle cite est vérifié (base, puis TMDB) avant affichage.

**Confidentialité**
- Seuls le texte de la demande et un résumé des goûts (8 films, quelques ambiances) sont envoyés à l'IA.
- Les offres gratuites peuvent utiliser ces demandes pour améliorer leurs modèles : c'est le cas indiqué par Google pour son offre gratuite. N'y écrivez rien de personnel.

**Ce qui exige une IA**
- Le **Critique** rédige un texte libre, ce que le moteur maison ne sait pas faire honnêtement. Sans IA, il l'indique.
- Les questions de quiz « inventées par le Critique » sont dans le même cas.
- Les anecdotes « recherchées sur le web » sont désactivées sur le site : les IA gratuites n'ont pas accès au web, et des sources inventées seraient pires que pas d'anecdotes.

## 3. Jeu « chacun sur son téléphone »
- **L'écran principal (télé ou ordinateur) est l'arbitre.** Il crée le salon et affiche un **QR code** et un lien `#rejoindre-CODE`.
- **Les questions** viennent de la banque vérifiée, ou des jeux : affiches, castings, résumés…
- **Le déroulé**
  - L'arbitre envoie chaque question à tous les téléphones.
  - Il reçoit les réponses **en privé** et mesure le temps avec **sa propre horloge**.
  - Il calcule les points et révèle la réponse avec le classement.
- **Coupures et reprise**
  - Un joueur qui recharge sa page ou perd le réseau retrouve sa place et ses points : un identifiant est conservé sur son téléphone.
  - Si l'écran principal est rechargé, il propose « Reprendre la partie ». Les téléphones se reconnectent tout seuls.
- **Technique**
  - Les appareils se parlent directement (WebRTC). Pour se trouver, ils utilisent **PeerJS Cloud**, gratuit, sans compte ni clé.
  - Si deux appareils ne peuvent pas se joindre directement (réseaux d'entreprise, certains réseaux 4G), PeerJS relaie la connexion par son serveur TURN gratuit.
  - Aucune donnée de partie n'est stockée sur un serveur.
- **Limite** : PeerJS Cloud est un service bénévole, sans garantie de disponibilité. En cas de panne, le jeu sur un seul écran reste disponible.

## 4. Catalogue : import de toute la base TMDB
Voir LISEZMOI.md, étape 2, pour la marche à suivre.

### Fonctionnement
1. **`import-catalog.mjs`** construit les **fiches détaillées**, 20 000 par défaut.
   - Il fait un échantillonnage équilibré : 11 époques × 22 régions du monde, plus l'animation, le documentaire et les « pépites ».
   - Chaque fiche demande une requête complète à TMDB.
2. **`import-all.mjs`** parcourt la **liste officielle de tous les films de TMDB**, l'export quotidien `movie_ids_MM_DD_YYYY.json.gz`.
   - Il les traite du plus au moins populaire.
   - Il garde chaque long-métrage sorti qui a une affiche et au moins N votes (3 par défaut, 0 possible).
   - Il écarte les contenus adultes, les vidéos, les courts-métrages, les films sans affiche et ceux qui ne sont pas encore sortis, en comptant chaque motif.
   - Chaque film vérifié est noté (`ext/state.json`), si bien qu'un import interrompu reprend où il s'était arrêté.
3. **`import-all.mjs --changes`**, chaque nuit, applique les modifications publiées par TMDB depuis la veille (Changes API) :
   - il actualise ou retire les films du catalogue étendu ;
   - il revérifie ceux qui avaient été écartés, au cas où une affiche aurait été ajoutée ;
   - il signale les fiches détaillées à actualiser en priorité (`changed-core.json`).
4. **Le workflow GitHub** (`.github/workflows/catalogue.yml`) enchaîne tout, publie les fichiers et se **relance tout seul** tant que l'import n'est pas fini (15 relances au plus).

### Volumes à prévoir

| Élément | Estimation |
|---|---|
| Fiches détaillées | Environ 3 Ko par film, soit environ 60 Mo pour 20 000 fiches |
| Catalogue étendu | Environ 110 octets par film, soit environ 35 Mo pour 300 000 films, découpés en fichiers de 25 000 films par décennie |
| GitHub | Ces volumes restent sous les limites. Chaque synchronisation ajoute un peu d'historique au dépôt. |
| Vercel | Les déploiements depuis GitHub n'ont pas de limite de taille pour les fichiers statiques (la limite de 100 Mo ne concerne que les envois en ligne de commande). |

### Contrôle
```
node check-catalog.mjs
```
Il recompte les fiches détaillées par niveau, le catalogue étendu, les doublons et le chevauchement entre les deux catalogues.

## 5. Services externes

| Service | Rôle | Variable | Coût | Sans lui |
|---|---|---|---|---|
| **TMDB** | Catalogue, images, recherche en direct, plateformes (JustWatch) | `TMDB_API_KEY` (Vercel **et** secret GitHub) | Gratuit, usage non commercial, attribution obligatoire | 556 œuvres historiques seulement |
| **Gemini, Groq, OpenRouter** | Compréhension plus fine, justifications rédigées, Critique | Voir § 2 | Gratuit, dans les limites des quotas | Moteur maison (tout fonctionne sauf le Critique) |
| **PeerJS Cloud** | Mise en relation des téléphones | Aucune | Gratuit | Jeu sur un seul écran |
| **OMDb** | Notes IMDb, Rotten Tomatoes, Metacritic | `OMDB_API_KEY` | Gratuit jusqu'à 1 000 requêtes par jour | Ces notes ne s'affichent pas |
| **Upstash Redis** | Profils partagés, limites d'usage | `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` | Gratuit | Limites par instance, pas de partage |
| **GitHub Actions** | Import et synchronisation | Secret `TMDB_API_KEY` | Gratuit (dépôt public) ou 2 000 min/mois (dépôt privé, voir ci-dessous) | Import manuel |
| **Vercel** | Hébergement | — | Gratuit (Hobby) | — |

**Dépôt privé**
- L'import complet consomme environ 600 à 900 minutes d'Actions, une seule fois.
- La synchronisation nocturne prend ensuite environ 10 minutes par nuit.
- Le total reste sous les 2 000 minutes gratuites par mois, sauf le mois du premier import, qui peut s'en approcher.

## 6. API

| Route | Méthode | Paramètres | Réponse |
|---|---|---|---|
| `/api/film?op=status` | GET | — | `{ ai, ia: [IA branchées], moteur: true, tmdb, omdb, store }` |
| `/api/film?op=movie&id=…` | GET | Identifiant TMDB | Fiche construite en direct |
| `/api/film?op=person2&id=…` | GET | Identifiant TMDB | Biographie et filmographie |
| `/api/search?q=…&mode=all\|ext\|text` | GET | Texte | Recherche TMDB en direct + plein texte de la base |
| `/api/browse?g=&y1=&y2=&co=&la=&rt1=&rt2=&minv=&maxv=&q=&sort=&page=` | GET | Filtres | Parcours des deux catalogues, 48 résultats par page |
| `/api/ai` | POST | `{ mode, messages, criteria, shown, seen, prefs, prefsText, profile, film, spoilers, games }` | Champs `source` (`ia` ou `moteur`), `provider`, `understoodBy`, `pickedBy` : l'interface dit toujours qui a compris et qui a choisi |
| `/api/sample` | POST | `{ input }` | Texte libre par une IA gratuite (501 si aucune n'est configurée) |

**Codes d'erreur de `/api/ai`**
- 429 : trop de demandes depuis la même adresse.
- 503 : `no_catalog`, ou `no_ai` (Critique sans IA).
- 502 : erreur inattendue.

## v7 — nouveaux fichiers

| Fichier | Rôle |
|---|---|
| `soiree.js` | Soirée : sélecteur d'étiquettes (envies et no-go), salon téléphones (PeerJS, comme les jeux), calcul équitable sur l'appareil, vote par balayage |
| `palmares.js` | Palmarès (icônes originales) sur les fiches films et personnes ; pages « grands cinéastes » (`#cineaste-…`) |
| `etiquettes.tsv` | 2 227 mots-clés TMDB traduits en français, avec leur famille (ton, thème, relation, personnage, surnaturel, lieu, époque, sous-genre, forme) |
| `build-extras.mjs` | Fabrique `data/cat/x/tags.json`, `ft.json` (étiquettes de chaque fiche détaillée) et `legacy.json` (affiches de la base éditoriale) |
| `import-awards.mjs` | Palmarès depuis Wikidata (SPARQL, CC0) → `data/cat/x/awards.json` ; Oscars, BAFTA, César, Golden Globes, Cannes, Venise, Berlin |
| `fins.json` | 110 analyses de fins rédigées par Contrechamp, indexées par numéro TMDB |
| `cineastes.json` | 106 portraits : texte, marques de fabrique, film « par où commencer » |
| `api/wiki.js` | `GET /api/wiki?tm=…` : fin de l'intrigue d'après Wikipédia (Wikidata P4947 → article fr, sinon en → section Synopsis/Plot), avec lien et licence CC BY-SA ; `&check=1` pour savoir s'il existe |

Options d'import ajoutées : `import-all.mjs --revisit --keep-unknown` (revérifie une fois les films écartés) ; workflow : modes `annexes` et champ `elargir`.
