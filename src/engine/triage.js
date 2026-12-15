/**
 * Moteur de triage SYNORIA.
 *
 * Principe : « L'IA comprend. Les règles décident. Un vérificateur contrôle. »
 *
 * Fonction pure : (situation, réponses) → orientation.
 * Aucune dépendance au DOM, aucun appel réseau. Testable exhaustivement.
 */

import { LEVEL, SEVERITY, isUnknown } from "../content/levels.js";

const URGENCE = LEVEL.URGENCE;
const CONSULTATION = LEVEL.CONSULTATION;

export const severityOf = (level) => SEVERITY[level] ?? 0;
export const mostSevere = (a, b) => (severityOf(a) >= severityOf(b) ? a : b);

export function matches(when, answers) {
  return Object.entries(when || {}).every(([questionId, expected]) => {
    if (expected === undefined) return true;
    const value = answers[questionId];
    if (value === undefined) return false;
    return Array.isArray(expected) ? expected.includes(value) : value === expected;
  });
}

export function remainingQuestions(situation, answers) {
  return situation.questions.filter((q) => answers[q.id] === undefined);
}
export function nextQuestion(situation, answers) {
  const remaining = remainingQuestions(situation, answers);
  return remaining.length > 0 ? remaining[0] : null;
}
export function progress(situation, answers) {
  const total = situation.questions.length;
  const done = total - remainingQuestions(situation, answers).length;
  return total === 0 ? 1 : done / total;
}

export function applySafetyFloor(level, answers) {
  const hasUnknown = Object.values(answers || {}).some(isUnknown);
  return hasUnknown ? mostSevere(level, CONSULTATION) : level;
}

export function evaluate(situation, answers = {}, options = {}) {
  if (!situation) throw new Error("Situation inconnue");
  const { safetyFloor = true } = options;

  let chosen = null;
  for (const rule of situation.rules) {
    if (matches(rule.when, answers)) {
      chosen = { level: rule.level, ruleId: rule.id, reason: rule.reason, delay: rule.delay };
      break;
    }
  }
  if (!chosen) {
    chosen = {
      level: situation.default.level,
      ruleId: situation.default.id,
      reason: situation.default.reason,
      delay: situation.default.delay,
    };
  }

  const level = safetyFloor ? applySafetyFloor(chosen.level, answers) : chosen.level;
  return {
    level,
    ruleId: chosen.ruleId,
    reason: chosen.reason,
    delay: chosen.delay,
    situationId: situation.id,
    situationTitle: situation.title,
    escalatedBySafety: level !== chosen.level,
  };
}

export const ABSOLUTE_RED_FLAGS = [
  { id: "RF-HEMORRAGIE", label: "Je saigne beaucoup, avec des caillots ou sans m'arrêter", level: URGENCE, reason: "Une hémorragie peut vider le sang très vite." },
  { id: "RF-MALAISE", label: "J'ai perdu connaissance, ou je me sens très faible et je vais m'évanouir", level: URGENCE, reason: "Perte de connaissance ou malaise intense : évaluation immédiate." },
  { id: "RF-GROSSESSE-SAIGNEMENT", label: "Je suis enceinte et je saigne", level: URGENCE, reason: "Tout saignement pendant la grossesse est un signe de danger." },
  { id: "RF-DOULEUR-SOUDAINE", label: "J'ai une douleur très forte et soudaine dans le bas du ventre", level: URGENCE, reason: "Une douleur soudaine et intense peut signaler une urgence." },
  { id: "RF-RESPIRATION", label: "J'ai du mal à respirer, ou une douleur dans la poitrine", level: URGENCE, reason: "Difficulté à respirer ou douleur thoracique : urgence vitale." },
  { id: "RF-CONVULSIONS", label: "J'ai eu des convulsions", level: URGENCE, reason: "Des convulsions nécessitent une prise en charge immédiate." },
  { id: "RF-FIEVRE-FORTE", label: "J'ai de la fièvre avec une douleur forte dans le bas du ventre", level: URGENCE, reason: "Fièvre et douleur pelvienne peuvent signaler une urgence." },
];

export const RED_FLAGS_BY_ID = Object.freeze(Object.fromEntries(ABSOLUTE_RED_FLAGS.map((f) => [f.id, f])));

export function redFlagResult(flagId) {
  const flag = RED_FLAGS_BY_ID[flagId];
  if (!flag) throw new Error(`Signe d'alerte inconnu : ${flagId}`);
  return {
    level: URGENCE,
    ruleId: flag.id,
    reason: flag.reason,
    situationId: "signe-alerte",
    situationTitle: "Signe d'alerte",
    escalatedBySafety: false,
  };
}
