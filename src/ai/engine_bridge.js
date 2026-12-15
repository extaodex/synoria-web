/**
 * Pont entre la conversation (texte libre / LLM) et le moteur de règles.
 * Le moteur calcule le verdict. L'IA ne décide jamais du niveau.
 */
import { SITUATIONS, SITUATIONS_BY_ID } from "../content/situations.js";
import { evaluate, ABSOLUTE_RED_FLAGS } from "../engine/triage.js";
import { LEVEL_INFO } from "../content/levels.js";
import { detectRedFlags, extractSignals, classify } from "./nlu.js";

export function getSituation(id) {
  return SITUATIONS_BY_ID[id] || null;
}

export function listSituations() {
  return SITUATIONS.map(({ id, title, subtitle }) => ({ id, title, subtitle }));
}

export function computeVerdict(situationId, answers) {
  const situation = getSituation(situationId);
  if (!situation) return null;
  const result = evaluate(situation, answers || {});
  const info = LEVEL_INFO[result.level] || LEVEL_INFO.consultation;
  return { ...result, levelLabel: info.label, levelShort: info.short, delay: result.delay || info.delay };
}

export function detectLocalRedFlag(text) {
  const flags = detectRedFlags(text);
  if (!flags.length) return null;
  const id = flags[0];
  const meta = ABSOLUTE_RED_FLAGS.find((f) => f.id === id);
  return meta ? { id, label: meta.label, reason: meta.reason } : { id, label: id, reason: "Signe d'alerte." };
}

export function suggestSituations(text) {
  const ranked = classify(text);
  return ranked.slice(0, 3).map((r) => {
    const s = getSituation(r.situationId);
    return s ? { id: s.id, title: s.title, score: r.score } : null;
  }).filter(Boolean);
}

export function extractFacts(text) {
  return extractSignals(text);
}

export function buildRulesContext() {
  // Compact context for the LLM: situations + question ids/options + rule summary.
  return {
    levels: ["urgence", "consultation", "pharmacie", "surveillance"],
    policy: "Le moteur de règles décide du niveau. L'IA ne diagnostique pas.",
    situations: SITUATIONS.map((s) => ({
      id: s.id,
      title: s.title,
      questions: s.questions.map((q) => ({ id: q.id, text: q.text, options: q.options.map((o) => o.value) })),
    })),
    red_flags: ABSOLUTE_RED_FLAGS.map((f) => ({ id: f.id, label: f.label })),
  };
}
