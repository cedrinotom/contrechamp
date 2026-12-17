# Contrechamp v6 — rapport de qualité

Mesures réelles, faites dans l'environnement de développement. Celui-ci n'a accès ni à TMDB ni aux IA en ligne : chaque mesure précise donc ce qu'elle prouve, et ce qu'elle ne prouve pas.

## 1. Moteur maison (compréhension sans IA) — mesuré

Suite de référence de 115 demandes (`tests/ai-suite.mjs`), passée dans le site complet avec le moteur maison seul, sur la base de test de 556 œuvres réelles. Rapport complet : `tests/ai-eval-report-moteur.json`.

| Mesure | Résultat |
|---|---|
| Demandes traitées sans erreur | 115 / 115 |
| Erreurs critiques (film inexistant, contrainte impérative violée) | **0** |
| Compréhension vérifiable (durées, époques, exclusions, violence, conversation, choix entre titres) | **30 / 36**. Les 6 écarts sont tous des cas « J'ai oublié le titre » : la base de test n'a pas de vrais synopsis (voir plus bas) |
| Questions de clarification | 6 : les 4 demandes volontairement vagues (« Un truc bien », « Je sais pas »…), la contradiction (« très violent mais sans aucune violence ») et « revoir un film que j'ai adoré » sans historique |
| Diversité des réalisateurs parmi les trois propositions | 100 % |
| Temps de réponse médian | 5 ms (sur la base de test) |

**Tests unitaires du moteur** (`npm test`, 13 tests) :
- négations, durées (y compris une durée qui ne concerne pas le film), époques ;
- fautes de frappe (« un flim comme interstelar »), personnes (« avec di caprio »), pays voulus et exclus ;
- conversation (« plus récent », « moins violent », « oublie Netflix », « remplace le premier », « j'ai déjà vu les trois ») ;
- demandes vagues, contradictions ;
- fusion IA + moteur, trois rôles distincts avec des justifications sans valeur manquante.

**Ce que ces chiffres ne mesurent pas**
- La pertinence des films proposés sur la vraie base : la base de test est petite, et ses notes et nombres de votes sont fictifs. Le taux de répétition (53 %) reflète surtout ces 556 films.
- « J'ai oublié le titre » sur de vrais synopsis. Le moteur combine le plein texte des synopsis et une recherche par mots-clés chez TMDB, en direct (par exemple « rêves » → mot-clé « dream »). Cette recherche n'a pas pu être essayée contre le vrai TMDB.

## 2. IA gratuites — mécanique vérifiée

Un faux service compatible OpenAI a joué trois rôles : un modèle retiré (404), un modèle au quota épuisé (429) et un modèle qui répond.

| Vérification | Résultat |
|---|---|
| Bascule automatique vers le modèle suivant | Oui : 404, puis 429, puis réponse |
| Modèles écartés gardés de côté | Oui : la demande suivante va directement au modèle qui fonctionne |
| Exclusions détectées par le moteur conservées si l'IA les oublie | Oui : « pas d'horreur, moins de 2 heures » conservés |
| Choix par l'IA limité aux films réels de la base | Oui (choix par numéro, puis vérification) |

**Non vérifié** : la qualité réelle de Gemini, Groq et OpenRouter sur les 115 demandes. Une fois une clé ajoutée, lancez `node tests/run-ai-eval.mjs https://votre-site.vercel.app` : c'est gratuit, mais cela consomme environ 230 demandes du quota du jour.

## 3. Jeu sur téléphones — testé de bout en bout

Test automatique (`tests/live-phones.py`) : un écran principal et deux téléphones (navigateurs séparés), avec un serveur PeerJS local.

| Étape | Résultat |
|---|---|
| Création du salon, code et QR code | Oui |
| Arrivée des joueurs par le lien du QR code | Oui, les deux noms apparaissent sur l'écran principal |
| Réponses privées, révélation automatique quand tout le monde a répondu | Oui |
| Un joueur recharge sa page en pleine partie | Il revient avec ses points (2 989 avant, 2 989 après) |
| L'écran principal est rechargé en pleine partie | « Reprendre la partie », les téléphones se reconnectent seuls, la partie continue à la bonne question |
| Podium sur l'écran principal et sur les téléphones | Oui |
| Questions issues des jeux (affiches, castings, résumés…) | Oui, partie complète jouée |
| Erreurs JavaScript | Aucune |

**Non testé** : le service public PeerJS Cloud et ses relais TURN, inaccessibles depuis l'environnement de développement, et de vrais téléphones sur des réseaux différents.

## 4. Import de toute la base — testé contre un faux TMDB de 120 000 films

| Vérification | Résultat |
|---|---|
| Lecture de l'export quotidien (contenus adultes et vidéos écartés) | 117 428 films retenus |
| Critères appliqués et comptés | 4 254 courts-métrages, 5 845 sans affiche, 6 044 avec trop peu de votes |
| Interruption volontaire, puis reprise | Même résultat qu'un import d'une traite : 101 285 films |
| Doublons dans le catalogue étendu | 0 |
| Doublons avec les fiches détaillées | 0 |
| Synchronisation (Changes API) | 167 films actualisés, 29 films écartés à revérifier |
| Taille des fichiers | 8,1 Mo pour 101 285 films (titres courts ; prévoir environ 35 Mo pour 300 000 vrais films) |
| `/api/browse` sur 101 841 films | De 26 à 303 ms, chargement compris |

**Non mesuré** : le nombre réel de films que gardera le vrai TMDB, et la durée réelle de l'import (estimée à 35 vérifications par seconde, la limite polie de TMDB).

## 5. Interface
- **Responsive** : aucun débordement, aucune cible tactile trop petite et aucune erreur sur 8 largeurs (360 à 1 920 px) × 13 pages, dont les nouvelles pages « Rejoindre » et « Quiz ».
- **Performance en local** (accueil, fiche, Découvrir) : LCP de 152 à 892 ms, CLS ≤ 0,041. Ouverture d'une fiche : 31 ms ; filtre : 67 ms.
- **Parcours complets rejoués sans erreur** : recherche Cmd+K, fiches empilées, Échap et retour, Concierge et sa suite, « J'ai oublié le titre », 4 parties de jeux jusqu'au podium.

## 6. Tests automatiques
`npm test` : **31 réussis sur 31**.
