# Contrechamp — diagnostic complet (19 décembre)

Mesures faites sur une copie du site avec la vraie base (495 576 films), dans Chrome, processeur ralenti 4 fois pour imiter un ordinateur modeste ou un téléphone.

## 1. Les affiches

| Problème | Cause | Correction (v7) |
|---|---|---|
| Dans les Jeux et la Soirée, des affiches « dessinées » au lieu des vraies | La Soirée et le duel utilisaient le générateur d'affiches de secours. Les 556 films de la base éditoriale n'avaient pas d'adresse d'affiche avant le chargement complet du catalogue | Vraies affiches partout. Un petit fichier `legacy.json` (50 Ko) donne dès l'ouverture les affiches de 515 de ces 556 films. Les jeux choisissent en priorité des films dont la vraie affiche est connue |
| Affiches lentes à apparaître | Chaque affiche manquante déclenchait une requête au serveur, une par une. Aucune connexion anticipée au serveur d'images de TMDB | Requêtes supprimées pour ces films. Connexion au serveur d'images préparée dès l'ouverture de la page |
| Page Jouer lourde | 28 images de fond en 1 280 pixels de large, même pour des vignettes de 300 pixels | Vignettes d'affiches en 185 pixels. Ailleurs, le navigateur choisit maintenant la taille adaptée (300, 780 ou 1 280 pixels) |
| Saccades au défilement sur Mac | Flou d'arrière-plan sur des dizaines d'éléments (badges, boutons) | Flou retiré des badges et des boutons secondaires. Il reste sur la barre de navigation et les fenêtres |

## 2. Les Jeux

| Problème | Correction |
|---|---|
| Deux portes d'entrée concurrentes (« Jouer » et « Quiz ») ; le mode téléphones était caché dans le Quiz | Une seule page en trois temps : 1. comment vous jouez (seul, ensemble sur cet écran, chacun sur son téléphone), 2. à quoi, 3. c'est parti |
| Grand fond d'écran de 86 % de la hauteur, quatre boutons concurrents, puis programmes, jeux, salons, niveaux mélangés | Page compacte. La liste des jeux s'adapte au mode choisi (les jeux de scène n'apparaissent pas en solo) |
| Rejoindre une partie demandait plusieurs écrans | Une case « Un code reçu ? » en haut de la page. Le QR code ouvre directement la bonne page |
| Défaut : en changeant de page pendant une partie, l'écran de jeu restait affiché par-dessus | Corrigé : la partie est mise de côté et reste disponible dans « Reprendre » |

## 3. La Soirée (« un film qui plaît à tout le monde »)

| Avant | Maintenant |
|---|---|
| 27 humeurs et 6 limites, sans recherche | Plus de 2 500 étiquettes : genres, humeurs, 2 222 mots-clés TMDB traduits en français et rangés en 9 familles, décennies, pays, langues, durées, réputation, plateformes, classification d'âge, personnes (réalisation, interprétation), et 25 « sensibilités » pour les no-go (gore, araignées, violences sexuelles…) |
| Tout se faisait sur un seul écran | Chacun peut choisir sur son téléphone (QR code), en secret ; l'écran principal n'affiche que le nombre d'envies et de no-go |
| Pas de vrai vote | Vote en balayant les affiches sur les téléphones (♥ oui, ~ pourquoi pas, ✕ non), ou en touchant les prénoms sur l'écran principal. Le film du soir s'affiche sur tous les écrans |
| Calcul approximatif | Les no-go sont des exclusions strictes. Une envie est satisfaite famille par famille. Le score protège la personne la moins comblée. Chaque proposition dit honnêtement « 2 envies sur 3 » pour chacun, sans pourcentage inventé |

Limite à connaître : les thèmes (mots-clés) ne sont connus que pour les fiches détaillées (20 271 films sur 23 016). Quand un no-go porte sur un thème, les films dont la fiche ne permet pas de le vérifier sont écartés par prudence, et le site le dit.

## 4. Les fiches films

- **Toucher une seconde fois** : sur l'aperçu d'un film, toucher l'affiche (ou toucher encore le même film) ouvre la fiche complète. Le bouton « Fiche complète » est maintenant le premier et le plus visible.
- **La fin expliquée** :
  - le bouton n'apparaît que si un texte existe vraiment, et il faut le toucher deux fois : le premier toucher prévient, le second révèle ;
  - 110 films à fin marquante ont une analyse rédigée : ce qui se passe, puis les lectures possibles ;
  - pour les autres films, le site cherche la fin de l'intrigue sur Wikipédia (en français, sinon en anglais), avec le lien et la licence CC BY-SA.
- **Palmarès** : Oscars, BAFTA, César, Golden Globes, Cannes, Venise et Berlin, avec victoires et nominations, sur les fiches films et les fiches personnes. La source est Wikidata, une base libre. Les icônes sont des dessins originaux, toujours accompagnés du nom du prix.

## 5. Les Univers

106 pages « grands cinéastes ». Chacune réunit :
- la photo ;
- un portrait en deux phrases ;
- trois marques de fabrique ;
- le film « par où commencer » ;
- le palmarès ;
- la filmographie présente dans Contrechamp, avec les vraies affiches.

## 6. La base de films

- **495 576 films** : 23 016 fiches détaillées et 472 560 films dans le catalogue étendu.
- **1 202 852 films TMDB** vérifiés sur 1 222 177.
- Films écartés :
  - 315 537 courts-métrages ;
  - 266 147 sans affiche ;
  - 119 903 de durée inconnue ;
  - 25 078 pas encore sortis ;
  - 3 597 avec trop peu de votes.
- **Défaut trouvé** : un film écarté n'était jamais revérifié. Changer les réglages ne servait donc à rien pour les films déjà vus.
- **Nouvelle option « élargir »** : revérifie une seule fois tous les films écartés, avec 0 vote minimum et en acceptant les durées inconnues. Gain attendu : de l'ordre de 100 000 films, en plusieurs heures automatiques.
- **Autre levier** : passer de 20 000 à 40 000 fiches détaillées. Cela ajoute synopsis, distribution et mots-clés, donc plus de films utilisables par les thèmes de la Soirée.

## 7. Performances mesurées (processeur ralenti 4 fois)

| Page | Avant | Après |
|---|---|---|
| Jouer, temps d'affichage | lourd (28 images HD) | 1,8 s, 21 vignettes légères |
| Jouer, plus long blocage | 258 ms | 205 à 297 ms, dont une partie due au chargement du catalogue en arrière-plan |
| Soirée, calcul des propositions sur toute la base | — | 0,3 s |
| Démarrage | 1 812 ms de blocages cumulés + 6 requêtes d'affiches | environ 870 ms ; aucune requête d'affiche pour la base éditoriale |

Le plus long blocage restant (environ 300 ms au ralenti, soit environ 75 ms sur un ordinateur normal) vient de la lecture du grand index de 6,8 Mo au démarrage, faite en arrière-plan.

## 8. Ce qui reste à faire

- **Direction artistique** : en attente de votre choix (A, B, C ou un mélange). Elle sera appliquée à tout le site.
- **Palmarès** : il apparaît après le premier passage du robot GitHub en mode `annexes`. Il est ensuite mis à jour chaque nuit. Il dépend de ce que contient Wikidata : quelques nominations anciennes peuvent manquer.
- **Fin expliquée (partie Wikipédia)** : la vérification se fait à l'ouverture de chaque fiche, puis elle est gardée en mémoire une semaine. Les films sans résumé détaillé sur Wikipédia n'ont pas de bouton.
