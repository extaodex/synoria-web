/**
 * Assistante Luna — logique locale déterministe.
 *
 * Rôle strict : comprendre la description, détecter les signes d'alerte,
 * proposer un parcours (situation) adapté. Elle ne diagnostique jamais,
 * ne prescrit jamais. La décision d'orientation est faite par le moteur.
 */

import { classify, detectRedFlags, extractSignals, CONFIDENCE_THRESHOLD, MARGIN_THRESHOLD } from "./nlu.js";
import { SITUATIONS_BY_ID } from "../content/situations.js";
import { redFlagResult } from "../engine/triage.js";
import { checkOutput, SAFE_FALLBACK } from "./verifier.js";

const GREETINGS = [
  "Bonjour, je suis Luna. Je ne peux pas poser de diagnostic ni donner de traitement. ",
  "Je peux t'aider à choisir l'orientation la plus prudente. ",
  "Décris ce que tu ressens avec tes mots, ou choisis une situation dans la liste.",
].join("");

export function greeting() {
  return GREETINGS;
}

/**
 * Analyse un message libre.
 * Retourne un objet d'action sûr :
 *  - { type: 'red-flag', flagId, result, message }
 *  - { type: 'suggest', situationId, confidence, message }
 *  - { type: 'clarify', candidates, message }
 *  - { type: 'fallback', message }
 */
export function respond(userText) {
  const text = String(userText || "").trim();
  if (!text) {
    return { type: "fallback", message: safe("Dis-moi ce qui t'inquiète, ou choisis une situation dans la liste.") };
  }

  // 1) Signes d'alerte absolus -> court-circuit
  const flags = detectRedFlags(text);
  if (flags.length > 0) {
    const flagId = flags[0];
    const result = redFlagResult(flagId);
    const msg = safe(
      "Ce que tu décris ressemble à un signe d'alerte. " +
      "Va aux urgences ou dans le centre de santé le plus proche maintenant. " +
      "Si tu peux, fais-toi accompagner. " +
      "Je ne peux pas poser de diagnostic, mais il ne faut pas attendre."
    );
    return { type: "red-flag", flagId, result, message: msg };
  }

  // 2) Classification vers une situation
  const ranked = classify(text);
  if (ranked.length === 0) {
    return {
      type: "fallback",
      message: safe(
        "Je n'ai pas bien compris ton message. " +
        "Peux-tu préciser : où se situe le problème (ventre, règles, pertes, sein, urines) et depuis quand ? " +
        "Tu peux aussi choisir une situation dans la liste."
      ),
    };
  }

  const top = ranked[0];
  const second = ranked[1];
  const confident = top.score >= CONFIDENCE_THRESHOLD && (!second || top.score - second.score >= MARGIN_THRESHOLD);
  const signals = extractSignals(text);

  if (confident) {
    const situation = SITUATIONS_BY_ID[top.situationId];
    if (!situation) return fallbackUnknown();
    const msg = safe(
      `Je comprends que cela concerne : « ${situation.title.toLowerCase()} ». ` +
      "Je ne peux pas poser de diagnostic. Si cela correspond, on fait le questionnaire pour choisir l'orientation la plus prudente. " +
      "Sinon, choisis une autre situation."
    );
    return { type: "suggest", situationId: top.situationId, confidence: top.score, signals, message: msg };
  }

  // 3) Ambigu -> clarification
  const candidates = ranked.slice(0, 3).filter((r) => r.score >= 2).map((r) => r.situationId).filter((id) => SITUATIONS_BY_ID[id]);
  if (candidates.length >= 2) {
    const names = candidates.map((id) => `« ${SITUATIONS_BY_ID[id].title} »`).join(", ");
    const msg = safe(
      `Je ne suis pas sûre de bien comprendre. Cela ressemble peut-être à : ${names}. ` +
      "Choisis la situation la plus proche, ou précise ton message."
    );
    return { type: "clarify", candidates, message: msg };
  }

  // 4) Faible confiance -> proposer le meilleur mais demander confirmation
  const situation = SITUATIONS_BY_ID[top.situationId];
  if (situation) {
    const msg = safe(
      `Je ne suis pas certaine, mais cela pourrait concerner : « ${situation.title.toLowerCase()} ». ` +
      "Choisis la situation la plus proche dans la liste pour qu'on utilise les bonnes questions."
    );
    return { type: "clarify", candidates: [top.situationId], signals, message: msg };
  }
  return fallbackUnknown();
}

function safe(text) {
  const checked = checkOutput(text);
  return checked.ok ? checked.safeText : SAFE_FALLBACK;
}

function fallbackUnknown() {
  return {
    type: "fallback",
    message: safe(
      "Je ne peux pas orienter à partir de ce message seul. " +
      "Choisis une situation dans la liste, ou va au centre de santé si tu as un doute."
    ),
  };
}
