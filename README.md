# SYNORIA (web)

Site statique d'orientation gynécologique pour le contexte Togo / Afrique de l'Ouest.

## Principe de sécurité (non négociable)
- **Orientation uniquement** : surveillance / conseil pharmacie / consultation / urgence.
- **Aucun diagnostic. Aucune prescription. Aucune posologie.**
- Ne jamais dire « cancer détecté / pas de cancer » et ne jamais rassurer à tort.
- En cas de doute, le moteur oriente vers la démarche la plus prudente.
- Les règles décident ; l'assistante aide à comprendre et à choisir un parcours.
- **Contenu à valider par un comité médical avant toute utilisation réelle.**

## Ce que contient le dépôt
- `index.html` + `src/` : site statique (HTML/CSS/JS ES modules, sans build).
- `src/content/` : référentiel (niveaux, situations, références).
- `src/engine/triage.js` : moteur de triage déterministe (testable).
- `src/ai/` : NLU locale, assistante Luna, vérificateur de sortie (garde-fou).
- `RECHERCHES.txt` : dossier de sources (versions utilisées >= 2024).
- `tests/triage.test.js` : tests unitaires (node:test).
- `scripts/llm-redteam.mjs` : test API optionnel (lit les clés depuis un fichier env hors dépôt).

## Lancer les tests
```bash
node --test tests/triage.test.js
```

## Lancer en local
```bash
python3 -m http.server 4173
# puis ouvrir http://127.0.0.1:4173
```

## Test LLM (optionnel, hors site)
Les clés API ne doivent **jamais** être commitées. Le script lit `SYNORIA_LLM_KEYS` depuis
un fichier env hors dépôt (ex. `/tmp/opencode/secrets/synoria-keys.env`).

```bash
SYNORIA_KEYS_FILE=/chemin/hors/repo/synoria-keys.env node scripts/llm-redteam.mjs
```

## Confidentialité
L'assistante intégrée au site fonctionne localement (règles + lexique). Aucune donnée de santé
n'est envoyée à un serveur par le site.

## Sources
Voir `RECHERCHES.txt` (OMS, NICE, IARC/Globocan 2024, autorités sanitaires togolaises). 
Numéros d'urgence affichés comme repères : à confirmer localement avant diffusion.
