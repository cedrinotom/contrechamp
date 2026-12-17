# Contrechamp v6 — suivi technique

Dernière mise à jour : 17 décembre 2026.

## Changements de la v6 (demande : tout gratuit)

| Avant (v5) | Maintenant (v6) |
|---|---|
| Intelligence : Claude, via l'API Anthropic, payante | **Moteur Contrechamp** (sans IA, toujours disponible) + **IA gratuites** facultatives (Gemini, Groq, OpenRouter, ou tout service compatible OpenAI), avec bascule automatique |
| Pas de jeu sur plusieurs téléphones sur le site | **Salons avec QR code**, écran principal arbitre, réponses privées, reconnexion, reprise (PeerJS, gratuit) |
| Catalogue : objectif de 10 000 fiches | **20 000 fiches détaillées + toute la base TMDB** (catalogue étendu), synchronisation chaque nuit, relance automatique |
| Recherche « J'ai oublié le titre » par Claude | Plein texte + mots-clés TMDB en direct, et une IA si elle est disponible |
| Dépendance npm `@anthropic-ai/sdk` | Aucune dépendance |

**Supprimé ou désactivé**
- `api/claude.js`.
- Les anecdotes « recherchées sur le web » sur le site : sans accès au web, une IA gratuite pourrait inventer des sources.
- La recherche par IA des notes et des plateformes : les notes viennent d'OMDb, et les plateformes de TMDB et JustWatch.

## Reste à faire, par priorité
1. **Lancer l'import** (LISEZMOI.md, étape 2) et relever le nombre réel de films avec `node check-catalog.mjs`.
2. **Ajouter une clé Gemini ou Groq**, puis lancer `node tests/run-ai-eval.mjs https://votre-site.vercel.app` pour mesurer la qualité réelle.
3. **Jouer une vraie partie sur des téléphones** connectés à des réseaux différents (Wi-Fi et 4G) pour vérifier PeerJS Cloud et ses relais.
4. **Embeddings** (recherche sémantique vectorielle) : non intégrés. Un fournisseur gratuit stable serait nécessaire.
5. **Recherche par image, Cinéma à l'aveugle, Où sommes-nous** : non commencés.
6. **Banque de questions vers 3 000** : à générer depuis les fiches détaillées, une fois l'import fait.
7. **Logo TMDB officiel** : fichier `tmdb-logo.svg` à ajouter.
8. **Espaces fines insécables** avant `? ! : ;` : non systématisées.
