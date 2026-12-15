/**
 * Compréhension du langage — 100 % local et déterministe.
 *
 * L'assistante ne « devine » pas un diagnostic : elle rapproche une phrase
 * libre d'une situation du référentiel, et détecte les signes d'alerte
 * absolus. Aucune donnée ne quitte l'appareil.
 */

export function normalize(input) {
  return String(input || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[’'`]/g, " ")
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

const NEGATIONS = ["pas", "jamais", "aucun", "aucune", "sans", "non"];

function isNegated(tokens, index) {
  const start = Math.max(0, index - 3);
  for (let i = start; i < index; i += 1) {
    if (NEGATIONS.includes(tokens[i])) return true;
  }
  return false;
}

function contains(text, phrase) {
  const normalized = normalize(phrase);
  const tokens = text.split(" ").filter(Boolean);
  const needle = normalized.split(" ").filter(Boolean);
  if (needle.length === 0) return false;
  // exact contiguous match
  for (let i = 0; i <= tokens.length - needle.length; i += 1) {
    let ok = true;
    for (let j = 0; j < needle.length; j += 1) {
      if (tokens[i + j] !== needle[j]) { ok = false; break; }
    }
    if (ok && !isNegated(tokens, i)) return true;
  }
  // loose ordered match within a small window (handles "regles tres abondantes")
  if (needle.length >= 2) {
    for (let i = 0; i < tokens.length; i += 1) {
      if (tokens[i] !== needle[0]) continue;
      let k = i + 1;
      let matched = 1;
      const windowEnd = Math.min(tokens.length, i + needle.length + 2);
      for (let j = 1; j < needle.length; j += 1) {
        let found = false;
        while (k < windowEnd) {
          if (tokens[k] === needle[j]) { found = true; k += 1; break; }
          k += 1;
        }
        if (found) matched += 1; else break;
      }
      if (matched === needle.length && !isNegated(tokens, i)) return true;
    }
  }
  return false;
}

export const LEXICON = {
  "saignement-abondant": [["regles abondantes",3],["saignement abondant",3],["saigne beaucoup",3],["beaucoup de sang",3],["hemorragie",3],["caillot",2],["caillots",2],["perte de sang",2],["protection",1],["sang",1]],
  "saignement-entre-regles": [["entre les regles",3],["entre mes regles",3],["en dehors des regles",3],["hors des regles",3],["hors regles",3],["saigne entre",3],["saignement entre",3],["spotting",3],["taches de sang",2],["petites pertes de sang",2],["sang entre",2]],
  "saignement-apres-rapports": [["apres les rapports",3],["apres un rapport",3],["post coital",3],["pendant les rapports",2],["quand je fais l amour",3],["saigne apres",2]],
  "saignement-apres-menopause": [["menopause",3],["plus de regles depuis",2],["regles arretees",3],["je ne suis plus reglee",2],["apres la menopause",3]],
  "retard-regles": [["retard de regles",3],["regles en retard",3],["pas de regles",3],["pas eu mes regles",3],["amenorrhee",3],["test de grossesse",3],["je crois que je suis enceinte",3],["regles irregulieres",2]],
  "douleur-bas-ventre": [["mal au ventre",3],["mal au bas ventre",3],["douleur pelvienne",3],["douleur abdominale",2],["bas du ventre",2],["bassin",2],["crampes",2],["ventre",1]],
  "douleur-pendant-rapports": [["mal pendant les rapports",3],["douleur pendant les rapports",3],["dyspareunie",3],["mal pendant l amour",3]],
  "pertes-vaginales": [["pertes vaginales",3],["ecoulement",2],["leucorrhee",3],["mauvaise odeur",3],["odeur",2],["pertes",2],["verdatre",2],["blanc epais",2]],
  "demangeaisons-vulve": [["demangeaison",3],["demangeaisons",3],["ca gratte",3],["qui gratte",2],["mycose",3],["brulure vulvaire",3],["vulve",1]],
  "brulures-urinaires": [["brulure quand je fais pipi",3],["brulures urinaires",3],["quand je fais pipi",2],["cystite",3],["urine",1],["uriner",1],["pipi",1]],
  "masse-sein": [["boule au sein",3],["boule dans le sein",3],["masse au sein",3],["grosseur",3],["nodule",2],["sein",1],["boule",1]],
  "ecoulement-mamelon": [["ecoulement du mamelon",3],["liquide qui sort du sein",3],["ecoulement du sein",3],["mamelon",2],["du lait",2]],
  "grossesse-saignement": [["enceinte et je saigne",3],["je saigne et je suis enceinte",3],["enceinte",2],["grossesse",2]],
};

const RED_FLAG_PATTERNS = [
  { id: "RF-HEMORRAGIE", test: (t) => contains(t, "saigne beaucoup") || contains(t, "hemorragie") || contains(t, "beaucoup de sang") || (contains(t, "caillot") && contains(t, "sang")) },
  { id: "RF-MALAISE", test: (t) => contains(t, "perdu connaissance") || contains(t, "evanoui") || contains(t, "je vais m evanouir") || contains(t, "tres faible") },
  { id: "RF-GROSSESSE-SAIGNEMENT", test: (t) => contains(t, "enceinte") && contains(t, "saigne") },
  { id: "RF-DOULEUR-SOUDAINE", test: (t) => (contains(t, "douleur") || contains(t, "mal")) && (contains(t, "soudaine") || contains(t, "d un coup") || contains(t, "brusquement")) },
  { id: "RF-RESPIRATION", test: (t) => contains(t, "mal a respirer") || contains(t, "difficulte a respirer") || contains(t, "douleur thoracique") || contains(t, "poitrine") },
  { id: "RF-CONVULSIONS", test: (t) => contains(t, "convulsion") || contains(t, "convulsions") },
  { id: "RF-FIEVRE-FORTE", test: (t) => contains(t, "fievre") && (contains(t, "ventre") || contains(t, "pelvienne") || contains(t, "bas ventre")) },
];

export function detectRedFlags(text) {
  const t = normalize(text);
  if (!t) return [];
  return RED_FLAG_PATTERNS.filter((p) => p.test(t)).map((p) => p.id);
}

export function classify(text) {
  const t = normalize(text);
  if (!t) return [];
  const results = [];
  for (const [situationId, entries] of Object.entries(LEXICON)) {
    let score = 0;
    const hits = [];
    for (const [phrase, weight] of entries) {
      if (contains(t, phrase)) { score += weight; hits.push(phrase); }
    }
    if (score > 0) results.push({ situationId, score, hits });
  }
  return results.sort((a, b) => b.score - a.score || a.situationId.localeCompare(b.situationId));
}

export function extractSignals(text) {
  const t = normalize(text);
  const signals = {};
  if (/\bdepuis\s+(aujourd hui|hier|ce matin)\b/.test(t) || contains(t, "moins de 24")) signals.depuis = "moins-24h";
  if (contains(t, "fievre")) signals.fievre = "oui";
  if (contains(t, "pas de fievre")) signals.fievre = "non";
  if (contains(t, "caillot") || contains(t, "caillots")) signals.caillots = "oui";
  if (contains(t, "vertige") || contains(t, "vertiges") || contains(t, "tete qui tourne")) signals.faiblesse = "oui";
  if (contains(t, "enceinte")) signals.grossesse = "oui";
  return signals;
}

export const CONFIDENCE_THRESHOLD = 3;
export const MARGIN_THRESHOLD = 2;
