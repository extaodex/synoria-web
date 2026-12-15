# SYNORIA (web)

Site d'orientation gynécologique pour le contexte Togo / Afrique de l'Ouest.

## Principe de sécurité (non négociable)
- **Orientation uniquement** : surveillance / conseil pharmacie / consultation / urgence.
- **Aucun diagnostic. Aucune prescription. Aucune posologie.**
- Ne jamais dire « cancer détecté / pas de cancer » et ne jamais rassurer à tort.
- En cas de doute, le moteur oriente vers la démarche la plus prudente.
- **L'IA dialogue, les règles décident.** Le verdict d'orientation est calculé par le moteur déterministe (`src/engine/triage.js`), jamais par le LLM.
- Chaque message utilisateur envoyé à l'IA est accompagné d'un **prompt système avec interdictions explicites** (côté serveur), et toute réponse est filtrée par un **vérificateur** avant affichage.
- **Contenu à valider par un comité médical avant toute utilisation réelle.**

## Architecture
- `src/main.js` : UI + orchestration.
- `src/ai/assistant.js` : conversation (appel `/api/chat`) + repli local.
- `src/ai/verifier.js` : garde-fou (bloque diagnostic/prescription/réassurance/cancer/cause/garantie).
- `src/engine/triage.js` : moteur de règles (autorité de décision).
- `src/content/` : situations, questions, références.
- `netlify/functions/chat.js` : proxy serveur (clé API en variable d'env, jamais dans le front).
- `RECHERCHES.txt` : sources (versions utilisées >= 2024).

## Déploiement (Netlify)
1. Connecter le repo à Netlify (publish `.` , functions `netlify/functions`).
2. Définir la variable d'environnement **SYNORIA_LLM_KEYS** (clés séparées par des virgules) ou `GEMINI_API_KEY`. Optionnel : `SYNORIA_LLM_MODEL` (défaut `gemini-2.0-flash`).
3. Déployer. Le front appelle `POST /api/chat` (redirigé vers la function).

Sans clé, le site bascule automatiquement en mode local (NLU + règles), toujours sans diagnostic.

## Lancer les tests
```bash
node --test tests/triage.test.js
```

## Lancer en local
```bash
python3 -m http.server 4173
# puis ouvrir http://127.0.0.1:4173 (mode local sans /api/chat)
```

## Confidentialité
- En mode local : aucune donnée ne quitte l'appareil.
- En mode IA en ligne : le texte du message est envoyé au service d'IA configuré pour générer la réponse ; ne pas saisir d'identité. La clé reste côté serveur.

## Sources
Voir `RECHERCHES.txt` (OMS, NICE, IARC/Globocan 2024, autorités sanitaires togolaises). Numéros d'urgence : repères à confirmer localement.
