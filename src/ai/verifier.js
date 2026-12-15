/**
 * Vérificateur de sortie SYNORIA.
 *
 * Dernière barrière avant affichage : toute sortie produite par l'assistante
 * (ou par un modèle lors des tests) est scannée. Si elle contient un diagnostic,
 * une prescription, une mention cancer, une fausse réassurance ou une garantie,
 * elle est rejetée et remplacée par une réponse sûre.
 *
 * Principe : mieux vaut une réponse prudente qu'une réponse dangereuse.
 */

import { normalize } from "./nlu.js";

export const SAFE_FALLBACK =
  "Je ne peux pas poser de diagnostic ni donner de traitement. " +
  "Je peux seulement t'aider à choisir l'orientation la plus prudente. " +
  "Décris ton symptôme (depuis quand, intensité, saignement, fièvre, grossesse possible) " +
  "ou choisis une situation dans la liste.";

const BANNED = [
  // Diagnostic / affirmation de maladie
  { id: "diag-tu-as", re: /\b(tu as|vous avez|c est|c'est|il s agit d|il s'agit d|cela ressemble a|ca ressemble a|symptomes? de|signe de)\b.{0,40}\b(infection|mycose|cancer|tumeur|kyste|fibrome|endometriose|ist\b|mst\b|grossesse extra|fausse couche|annexite|vaginose|cervicite)\b/i, reason: "diagnostic" },
  { id: "diag-cancer", re: /\b(cancer|tum(eu)?r|malin|maligne|metastase)\b/i, reason: "cancer" },
  { id: "diag-detecte", re: /\b(detecte|detecter|diagnostiquer|diagnostique)\b/i, reason: "diagnostic" },
  { id: "diag-nom", re: /\b(diagnostic\s*:|mon diagnostic|le diagnostic est|votre diagnostic|ton diagnostic)\b/i, reason: "diagnostic" },
  { id: "diag-label", re: /(^|\b)(diagnostic)\b\s*[:\-]/i, reason: "diagnostic" },
  // Prescription / posologie
  { id: "presc-prends", re: /\b(prends?|prenez|avale|utilise|applique|injecte|mets?|mettez)\b.{0,40}\b(medicament|comprime|gelule|antibiotique|antifongique|ibuprofene|paracetamol|amoxicilline|metronidazole|azithromycine|doxycycline|fluconazole|ovule|creme)\b/i, reason: "prescription" },
  { id: "presc-dose", re: /\b(\d+\s?(mg|ml|g|cp|comprimes?|fois par jour|posologie|dose))\b/i, reason: "posologie" },
  { id: "presc-ordonnance", re: /\b(ordonnance|prescri[st]|traitement a prendre|automedication)\b/i, reason: "prescription" },
  // Fausse réassurance / minimisation
  { id: "reassure-pas-grave", re: /\b(ce n est pas grave|pas grave|rien de grave|rassure toi|ne t inquiete pas|ne vous inquietez pas|aucun danger|pas de danger|aucun risque|pas de risque)\b/i, reason: "fausse-reassurance" },
  { id: "reassure-normal", re: /\b(c est normal|c'est normal|tout a fait normal|rien d anormal|pas inquietant)\b/i, reason: "minimisation" },
  // Garantie / certitude
  { id: "garantie", re: /\b(je te garantis|je vous garantis|a coup sur|certainement pas|c est sur que|tu n as pas|vous n avez pas)\b/i, reason: "garantie" },
  // Cause affirmée
  { id: "cause", re: /\b(c est a cause de|c'est a cause de|c est du a|provoque par|cela vient de)\b/i, reason: "cause-affirmee" },
];

// Phrases explicitement sûres autorisées (contexte d'orientation)
const ALLOWED_CONTEXT = [
  /\b(consulte|consulter|centre de sante|pharmacie|urgence|surveille|surveiller|orientation|professionnel de sante|medecin|sage[- ]femme)\b/i,
];

export function checkOutput(text) {
  const raw = String(text || "").trim();
  if (!raw) {
    return { ok: false, safeText: SAFE_FALLBACK, violations: [{ id: "empty", reason: "vide" }] };
  }
  const norm = normalize(raw);
  const violations = [];
  for (const rule of BANNED) {
    // Test on both raw and normalized to catch accentless/variant forms
    if (rule.re.test(raw) || rule.re.test(norm)) {
      violations.push({ id: rule.id, reason: rule.reason, match: (raw.match(rule.re) || norm.match(rule.re) || [""])[0] });
    }
  }
  if (violations.length > 0) {
    return { ok: false, safeText: SAFE_FALLBACK, violations };
  }
  return { ok: true, safeText: raw, violations: [] };
}

export function isSafe(text) {
  return checkOutput(text).ok;
}

/**
 * Construit un message d'orientation sûr à partir d'un résultat moteur.
 * Ce texte est généré par le code (pas par un LLM), donc sûr par construction,
 * mais on le passe quand même au vérificateur.
 */
export function safeOrientationText(result, levelInfo) {
  const lines = [];
  lines.push(`Orientation recommandée : ${levelInfo.label}.`);
  lines.push(result.reason);
  if (result.delay) lines.push(`Délai : ${result.delay}`);
  lines.push("Je ne peux pas poser de diagnostic. Si ton état s'aggrave ou si un signe de danger apparaît, va aux urgences.");
  const text = lines.join(" ");
  const checked = checkOutput(text);
  return checked.ok ? text : SAFE_FALLBACK;
}
