# Contrechamp — document de suivi de la refonte (v4)

Dernière mise à jour : 16 décembre 2026.

Ce document suit l'avancement du cahier des charges en 43 sections. Les statuts veulent dire :
- **Fait** : le code existe, il est branché et il a été testé.
- **Partiel** : une partie fonctionne et la limite est écrite.
- **Reporté** : rien n'a été livré, et la raison est donnée.

## 1. Ce qui a été préservé

- Le nom, le logo aux deux triangles, Anton (police condensée) et Instrument Serif (italique éditoriale). Inter sert au texte. Il n'y a que trois polices.
- La navigation flottante et la bascule VO / FR des titres, avec traduction au toucher.
- Le catalogue de 556 œuvres et leurs identifiants (`titre-année`). Seul ajout : *Triangle of Sadness*.
- Les imports Letterboxd (pseudo, ZIP, CSV), les films vus, les notes, les coups de cœur, les watchlists et les abonnements.
- Les notes, les plateformes avec leurs logos, les pages personnes en 3D, le mode Soirée avec ses débats et le quiz en direct (version Claude).
- Les 25 parcours du Réseau, repris tels quels comme Univers culturels. Mêmes identifiants, même ordre.
- Les anciennes adresses `#reseau`, `#parcours`, `#ligne-…` et `#parcours-…` redirigent vers `#univers` et `#univers-…`.

## 2. Données éditoriales ajoutées

| Fichier | Contenu | Nature |
|---|---|---|
| `meta.csv` | Pour 556 œuvres : popularité de 1 à 4, durée indicative, profil émotionnel sur 12 dimensions (0 à 3), ambiances, univers visuels, contextes (seul, à deux, entre amis, débat) | Estimations éditoriales, affichées comme telles |
| `jeux.json` | 50 accroches originales, 52 « très mal résumés », 36 pitchs avec mots interdits, 39 mimes, 20 dilemmes, 12 duels, 16 points communs, 16 sujets de procès, 14 « qui dans la pièce », 40 paires « Le Contrechamp », 25 Univers (émotionnels, esthétiques, psychologiques, culturels) | Textes originaux de Contrechamp, sans spoiler. Toutes les références de films ont été vérifiées dans le catalogue par un script |

## 3. Phases

### Phase 1 — Visuel : **Fait**

- **Design system** (`index.html`) : jetons de couleur, d'espacement, de rayons et de durées ; échelle typographique avec titres fluides selon leur longueur ; zones ivoire ; boutons, puces et champs.
- **Palettes de 7 couleurs par film** (`core.js`) : dominante, secondaire, accent, surface, texte, tonalité lumineuse et tonalité profonde. L'ordre de priorité est le suivant :
  - palette éditoriale (Dune, Her, Interstellar, Nocturnal Animals, La La Land, Call Me by Your Name, Aftersun, The Grand Budapest Hotel, Challengers, In the Mood for Love) ;
  - palette extraite des photographies TMDB par canvas, mise en cache ;
  - palette dérivée de la couleur clé, qui sert de secours.

  Le violet et le bleu génériques sont désaturés et jamais en noir pur. Les couleurs changent en fondu grâce à `@property`, et un grain argentique fin est appliqué.
- **Motion** : apparitions progressives, cascades, transition continue de l'affiche vers la fiche (View Transitions), Ken Burns sur les photographies. Tout est coupé si `prefers-reduced-motion` est actif.
- **Aperçus au survol** (`engine.js`) : la carte s'ouvre après 600 ms, à droite ou à gauche selon la place. Elle montre :
  - un fondu de photographies TMDB ;
  - l'accroche ou le synopsis, les repères et les ambiances ;
  - les actions Découvrir, Bande-annonce, Ma liste, Déjà vu, Plus comme celui-ci et Pas mon style.

  Le fond de la page prend les couleurs du film. Sur mobile et au clavier, un bouton « i » ouvre l'aperçu, et Échap le ferme. **Pas de vidéo** : aucune source d'extraits courts autorisés n'est branchée, et le cahier interdit de découper les bandes-annonces.
- **Accueil en 12 sections** (`home.js`), dans l'ordre :
  1. film du jour personnalisé, varié et sans répétition (accroche, vrai synopsis, ambiance, durée, réalisateur, Découvrir, Bande-annonce, Ma liste, Surprends-moi) ;
  2. Concierge ;
  3. recommandations ;
  4. émotions ;
  5. films à découvrir plus tôt ;
  6. « Parce que vous avez aimé » ;
  7. Univers ;
  8. Mélange ;
  9. culture ;
  10. jeux ;
  11. soirée ;
  12. continuer.
- **Fiche film** (`film.js`) :
  - **premier écran** : synopsis visible (TMDB, ou rédigé par l'IA avec mention), accroche, émotions, bande-annonce, liste et accès direct à « Où le regarder » ;
  - **à la suite** : « Pourquoi ce film pourrait vous plaire » (raisons réelles uniquement), « À savoir avant de commencer », profil émotionnel, indications pratiques, plateformes, notes, regard du Critique, distribution, univers visuel (palette et galerie), production (TMDB), anecdotes, films similaires, recommandations TMDB, Le Contrechamp, Après le générique (masqué), liens externes ;
  - **anecdotes** : uniquement avec une source consultable.
- **Découvrir** : filtres essentiels (type, émotion, durée, statut, tri) et filtres avancés repliables (genres, époque, région, univers visuel, contexte, notoriété, violence et concentration maximales). Les critères actifs se retirent d'un toucher. L'état et la position de défilement sont conservés au retour.
- **Les Univers** (`univers.js`) : 4 familles et 50 univers. Chacun a une photographie panoramique animée, sa palette, une présentation, une sélection, une progression, l'enregistrement et le partage. Les parcours culturels sont ordonnés et chaque étape se marque comme vue.
- **Navigation** : Accueil, Découvrir, Les Univers, Jouer, Soirée, Profil. Sur mobile, cinq onglets, et le profil se trouve en haut.

### Phase 2 — Jeux : **Fait**, sauf exceptions notées

**Machine à états** (`games.js`) : annonce de manche → question → réponse → révélation → classement → podium. Les parties sont sauvegardées et peuvent être reprises.

**Mini-jeux livrés (21)** :
1. Très mal résumé
2. L'accroche
3. Le casting mystère (unicité du trio vérifiée)
4. Cinq indices
5. Le point commun (personne commune ou thème éditorial)
6. Qui suis-je ?
7. Le grand intrus
8. Avant / après (glisser-déposer et boutons)
9. Qui a joué avec qui ? (fausses pistes choisies dans d'autres époques et d'autres pays)
10. Info ou intox (affirmations tirées des données du catalogue)
11. Un plan suffit
12. Le détail qui tue
13. La palette mystère
14. Le film sans son titre
15. Pitch impossible
16. Le mime
17. Le bluff du cinéphile
18. Qui dans la pièce ?
19. Le procès
20. Choix impossible
21. La dernière bobine (finale, points doublés)

À cela s'ajoute « La grande culture », la banque de questions auditée.

**Jeux réservés au site** : Un plan suffit, Le détail qui tue, Le film sans son titre et Le bluff ont besoin des images et des synopsis TMDB. Sur la version Claude, ils sont masqués et la page l'explique.

**Niveaux** : Ciné du dimanche, Pop-corn, Cinéphile, Premier rang, et « Tout le monde joue » (35 / 40 / 20 / 5 %). En solo, la difficulté s'adapte :
- trois bonnes réponses d'affilée font monter d'un cran ;
- deux erreurs font redescendre.

**Anti-répétition** : les 600 dernières questions sont mémorisées.

**Validation tolérante** :
- titres VO, français ou originaux ;
- articles ignorés et chiffres romains convertis ;
- fautes de frappe tolérées selon la longueur, sans tolérance pour les titres de 4 lettres ou moins ;
- titre principal sans sous-titre accepté s'il n'est pas ambigu ;
- nom de famille seul accepté s'il est unique ;
- bouton « Cette réponse devrait être acceptée », qui crédite les points et enregistre la contestation.

**Modes** :
- **disponibles** : partie rapide, soirée (meneur qui valide sur un seul écran), solo chronométré, équipes (un nom d'équipe par ligne), coopératif (score commun), défi du jour (même série pour tous, chaque jour), sur mesure, et six programmes (Partie rapide, La Grande Séance, Soirée pop-corn, Ciné-club, Apéro express, Soirée créative) ;
- **version Claude seulement** : le quiz en direct sur les téléphones (`#quiz`).

**Points** :
- 500, 750 ou 1 000 selon la difficulté ;
- bonus de rapidité de 100 points au plus (solo chronométré) ;
- bonus de série plafonné à 200 ;
- indices dégressifs ;
- aucun point retiré.

**Jokers** : Indice, 50/50, Double, Changer, +15 s. Chacun s'utilise une fois, et sa règle s'affiche avant l'activation.

**Départage** : points, puis bonnes réponses, puis rapidité, puis une question d'année. Le score se vérifie dans « Détail des points ».

**Fin de partie** : podium animé, distinctions (Œil de lynx, Encyclopédie, Sur sa lancée, Conteur, Éclair), récapitulatif partageable et sons sobres qu'on peut couper.

**Audit des questions** : la structure des 125 questions est vérifiée automatiquement (4 propositions distinctes, pas de doublon, réalisateurs conformes au catalogue), et chaque fait a été relu : 0 erreur trouvée.

**Volume réel** :
- 243 énigmes rédigées et vérifiées : 125 questions, 52 résumés, 50 accroches et 16 points communs ;
- des générateurs qui ne produisent que des questions vérifiables par les données du catalogue (intrus, chronologie, casting, cinq indices, qui suis-je, info ou intox, qui a joué avec qui).

L'objectif de 300 questions **rédigées** n'est pas encore atteint, et la banque n'a pas été gonflée artificiellement pour y arriver.

### Phase 3 — Intelligence : **Fait**, avec repli réel sans IA

- **Moteur hybride** (`engine.js`) : notes Letterboxd, profil manuel (films aimés, ambiances et genres aimés ou évités), réactions (« Pas mon style », liste, vus) et similarité sur le profil émotionnel, les ambiances, l'esthétique, les genres et les cinéastes.
- **Concierge** :
  - **interprétation** : analyse locale en français (envies, négations comme « pas de », durées, contexte, notoriété, époque, origine, personnes, films de référence comme « comme Her et Lost in Translation ») ;
  - **critères modifiables** sous forme de puces ;
  - **contraintes** obligatoires, puis pertinence et diversification ;
  - **trois propositions** : le choix évident, la pépite et le pari, chacune avec ses vraies raisons.

  L'IA ne sert qu'à affiner l'interprétation, si on l'active, et la personne est prévenue que sa phrase est envoyée à Anthropic. Les films viennent toujours du catalogue réel.
- **Critique** : regard sur la fiche, Après le générique (avec spoilers et masqué), portrait du profil, conversation. Tout est signalé comme texte d'IA.
- **Profil manuel et ADN cinéma** dans le profil.
- **Pas fait** : le Programmateur, le Styliste, l'Arbitre et le Partenaire de débat n'ont pas d'écran à eux. Leurs fonctions existent ailleurs : Univers et programmes de jeux, palettes, validation et contestations, débats du mode Soirée.

### Phase 4 — Soirée : **Partiel**

- **« Ce soir, on regarde quoi ? »** : envies et limites de chacun, propositions équitables qui maximisent la personne la moins satisfaite, vote, puis gagnant. Les films déjà vus sont exclus sans dire qui les a vus.
- **Débats Letterboxd** : conservés.
- **Pas fait** : les salons multijoueurs sur téléphones avec QR code et autorité serveur sur le site. Ils demandent un service temps réel, comme Pusher, Ably ou Liveblocks, ou une base avec abonnements, qui n'est pas configuré.

### Phase 5 — Découverte : **Partiel**

- **Fait** : Mélange de… (`#melange`), ADN cinéma, « J'ai combien de temps » (durées dans le Concierge et Découvrir) et parcours (Univers culturels ordonnés).
- **Reporté** :
  - recherche par image, car il faut un modèle de vision et une politique de conservation des images ;
  - Cinéma à l'aveugle ;
  - Info ou intox par anecdotes, remplacé par des affirmations tirées des données ;
  - Où sommes-nous, faute de données de lieux vérifiées ;
  - courbes émotionnelles, car aucune donnée fiable minute par minute n'existe.

## 4. Sécurité et données

- **Clés** : aucune clé dans le code client. Elles passent par les variables d'environnement Vercel et les routes `api/`.
- **`api/claude.js`** :
  - limite de 60 demandes par heure et par adresse IP, réglable avec `AI_LIMIT_PER_HOUR` ;
  - le compteur utilise Upstash s'il est configuré, sinon la mémoire ;
  - taille des demandes limitée et modèle restreint à une liste blanche.
- **`api/film.js`** : paramètres validés et tronqués.
- **`api/store.js`** : listage interdit hors des collections publiques (`films`, `profiles`, `parcours`, `fiches`). Les états personnels ne sont jamais listables.
- **Historiques Letterboxd** : ils restent sur l'appareil par défaut. Le partage avec les amis est une option explicite du profil, qu'on peut retirer.
- **Soirée** : seuls les profils partagés apparaissent. Les invités ajoutés le soir ne sont pas enregistrés.
- **Images** : aucune image importée n'est conservée, puisque la recherche par image n'est pas livrée.
- **Textes produits par l'IA** : tous signalés. Aucune réponse d'IA n'est simulée.
- **Données éditoriales** : signalées comme estimations.

## 5. Tests réalisés

Les tests ont tourné dans Chrome sans interface, avec Playwright.

**Pages** : toutes les routes sur ordinateur (1366 px) et sur mobile (390 px), sans erreur JavaScript et sans débordement horizontal.

**Contenus** :
- les 22 générateurs de jeux, avec 24 tirages chacun sur les 4 niveaux : aucune question vide, 1 seule bonne réponse et des propositions distinctes ;
- la validation des réponses : « le parain » → Le Parrain, « kubrik » → Kubrick, « rocky 2 » → Rocky II, « hero » ≠ Her ;
- le Concierge sur 4 demandes types, avec retrait des critères.

**Parties complètes jouées au clic** : partie rapide en solo, La Grande Séance à 3 joueurs, Soirée créative à 3 et défi du jour. Toutes vont jusqu'au podium sans erreur.

**Fonctions** : aperçu au survol et ses actions, filtres et retour, « Ce soir, on regarde quoi ? » avec vote, profil manuel et ADN.

**Version Claude** : testée avec des capacités simulées.

**Pas testé** : les vraies API TMDB, OMDb et Anthropic, car le réseau du bac à sable les bloque. Il faut aussi vérifier en ligne que TMDB autorise la lecture des pixels de ses images pour extraire les palettes. Sinon, la palette de secours s'applique.

## 6. Variables d'environnement (Vercel)

| Variable | Rôle | Obligatoire |
|---|---|---|
| `TMDB_API_KEY` | Affiches, photographies, synopsis, distribution, plateformes, bandes-annonces, jeux visuels | Fortement conseillée |
| `OMDB_API_KEY` | Notes IMDb, Rotten Tomatoes et Metacritic | Non |
| `ANTHROPIC_API_KEY` | Critique, affinage du Concierge, anecdotes sourcées | Non (le site marche sans) |
| `UPSTASH_REDIS_REST_URL` et `UPSTASH_REDIS_REST_TOKEN` | Profils partagés, fiches en cache, limite d'usage de l'IA | Non |
| `AI_LIMIT_PER_HOUR` | Plafond de demandes d'IA par adresse IP (60 par défaut) | Non |

## 7. Reste à faire, par priorité

1. Salons multijoueurs sur téléphones (QR code, votes, autorité serveur) avec un service temps réel.
2. Porter la banque rédigée à 300 questions vérifiées.
3. Extraits vidéo autorisés pour les aperçus, si une source licite est trouvée.
4. Recherche par image et Cinéma à l'aveugle.
5. Écrans dédiés au Programmateur et au Styliste.
