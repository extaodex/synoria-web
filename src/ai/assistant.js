/**
 * Assistante SYNORIA (IA au 1er plan, garde-fous stricts).
 *
 * - Chaque message utilisateur est envoyé au backend (/api/chat) avec un prompt
 *   système qui liste les interdictions. La clé API reste côté serveur.
 * - Le moteur de règles calcule le verdict (jamais le LLM).
 * - Toute sortie passe par le vérificateur local avant affichage.
 * - Si l'API échoue, repli sur le mode local (NLU + règles).
 */

import { classify, detectRedFlags, extractSignals, CONFIDENCE_THRESHOLD, MARGIN_THRESHOLD } from "./nlu.js";
import { SITUATIONS_BY_ID, SITUATIONS } from "../content/situations.js";
import { redFlagResult } from "../engine/triage.js";
import { checkOutput, SAFE_FALLBACK } from "./verifier.js";
import { buildRulesContext } from "./engine_bridge.js";
import { generateReply } from "./llm.js";

const HISTORY = [];
const MAX_HISTORY = 10;

export function greeting() {
  return "Bonjour, je suis SYNORIA. Je suis là pour t'aider à choisir la bonne démarche face à ce que tu ressens. " +
    "Je ne pose pas de diagnostic et je ne donne pas de traitement. " +
    "Dis-moi simplement ce qui t'inquiète, avec tes mots.";
}

export function resetConversation() {
  HISTORY.length = 0;
}

function pushHistory(role, content) {
  HISTORY.push({ role, content: String(content || "").slice(0, 800) });
  if (HISTORY.length > MAX_HISTORY) HISTORY.splice(0, HISTORY.length - MAX_HISTORY);
}

function safe(text) {
  const checked = checkOutput(text);
  return checked.ok ? checked.safeText : SAFE_FALLBACK;
}

function localRespond(userText) {
  const text = String(userText || "").trim();
  if (!text) {
    return { type: "fallback", message: safe("Dis-moi ce qui t'inquiète, avec tes mots (où, depuis quand, l'intensité).") };
  }
  const flags = detectRedFlags(text);
  if (flags.length > 0) {
    const flagId = flags[0];
    const result = redFlagResult(flagId);
    const msg = safe(
      "Ce que tu décris est un signe qui demande une aide immédiate. " +
      "Va maintenant au centre de santé le plus proche ou aux urgences. " +
      "Si tu peux, fais-toi accompagner. Je ne peux pas poser de diagnostic, mais il ne faut pas attendre."
    );
    return { type: "red-flag", flagId, result, message: msg };
  }
  const ranked = classify(text);
  const signals = extractSignals(text);
  if (ranked.length === 0) {
    return {
      type: "fallback",
      signals,
      message: safe("Je veux bien t'aider. Peux-tu me préciser : où ça se situe (ventre, règles, pertes, sein, urines), depuis quand, et s'il y a de la fièvre ou une grossesse possible ?"),
    };
  }
  const top = ranked[0];
  const second = ranked[1];
  const confident = top.score >= CONFIDENCE_THRESHOLD && (!second || top.score - second.score >= MARGIN_THRESHOLD);
  if (confident) {
    const situation = SITUATIONS_BY_ID[top.situationId];
    if (!situation) return fallbackUnknown();
    const msg = safe(`D'accord, merci de m'avoir expliqué. Ce que tu décris ressemble à « ${situation.title.toLowerCase()} ». Pour t'orienter au mieux, je vais te poser quelques questions simples. On commence ?`);
    return { type: "suggest", situationId: top.situationId, confidence: top.score, signals, message: msg };
  }
  const candidates = ranked.slice(0, 3).filter((r) => r.score >= 2).map((r) => r.situationId).filter((id) => SITUATIONS_BY_ID[id]);
  if (candidates.length >= 2) {
    const names = candidates.map((id) => `« ${SITUATIONS_BY_ID[id].title} »`).join(", ");
    return { type: "clarify", candidates, signals, message: safe(`Je veux être sûre de bien te comprendre. Cela peut ressembler à : ${names}. Lequel se rapproche le plus de ce que tu vis ?`) };
  }
  const situation = SITUATIONS_BY_ID[top.situationId];
  if (situation) {
    return { type: "clarify", candidates: [top.situationId], signals, message: safe(`Je ne suis pas totalement certaine, mais cela peut concerner « ${situation.title.toLowerCase()} ». Est-ce bien ça, ou c'est autre chose ?`) };
  }
  return fallbackUnknown();
}

function fallbackUnknown() {
  return { type: "fallback", message: safe("Je n'arrive pas à bien situer le problème avec ces éléments. Choisis la situation la plus proche dans la liste, ou va au centre de santé si tu as un doute.") };
}

async function callLLM(message, context) {
  return await generateReply(message, HISTORY.slice(-10), context);
}

function mergeSignals(into, from) {
  if (!from || typeof from !== "object") return into;
  const allowed = new Set(["depuis","fievre","caillots","faiblesse","grossesse","douleur","saignement","abondance","malaise"]);
  for (const [k, v] of Object.entries(from)) {
    if (!allowed.has(k)) continue;
    if (typeof v === "string" && v) into[k] = v;
  }
  return into;
}

function normalizeSituationId(id) {
  if (!id || typeof id !== "string") return null;
  return SITUATIONS_BY_ID[id] ? id : null;
}

/**
 * Réponse principale. Toujours sûre.
 * context: { currentSituationId, answers, engineVerdict }
 */
export async function respond(userText, context = {}) {
  const text = String(userText || "").trim();
  pushHistory("user", text);

  // 1) Local red-flag hard stop (never wait on network)
  const flags = detectRedFlags(text);
  if (flags.length > 0) {
    const flagId = flags[0];
    const result = redFlagResult(flagId);
    const message = safe("Ce que tu décris ressemble à un signe qui demande une aide immédiate. Va maintenant au centre de santé le plus proche ou aux urgences. Fais-toi accompagner si possible. Je ne peux pas poser de diagnostic, mais il ne faut pas attendre.");
    pushHistory("assistant", message);
    return { type: "red-flag", flagId, result, message, source: "local-rule" };
  }

  // 2) Build context for LLM (includes rules/engine state, not a medical decision by LLM)
  const localSignals = extractSignals(text);
  const localSuggestions = suggestSituationsSafe(text);
  const engineContext = {
    policy: "Le moteur de règles décide. L'IA reformule et pose des questions. Aucune décision médicale par l'IA.",
    known_situations: SITUATIONS.map((s) => ({ id: s.id, title: s.title })),
    local_suggestions: localSuggestions,
    local_signals: localSignals,
    current_situation_id: context.currentSituationId || null,
    answers_so_far: context.answers || {},
    engine_verdict: context.engineVerdict || null,
    rules_context: buildRulesContext(),
  };

  // 3) Try LLM (proxy server first, then user-provided local key), else local fallback
  let llm = null;
  try {
    llm = await callLLM(text, engineContext);
  } catch {
    llm = null;
  }

  // 4) If LLM responded safely, use it for conversation BUT keep rule authority
  if (llm && llm.ok && typeof llm.reply === "string") {
    const safeReply = safe(llm.reply);
    const llmSituation = normalizeSituationId(llm.situation_id);
    const mergedSignals = mergeSignals({ ...localSignals }, llm.extracted);
    const redFlag = typeof llm.red_flag === "string" ? llm.red_flag : null;

    // LLM detected red flag -> trust local red flag map
    if (redFlag && redFlag.startsWith("RF-")) {
      try {
        const result = redFlagResult(redFlag);
        const message = safeReply || safe("Ce que tu décris demande une aide immédiate. Va aux urgences maintenant.");
        pushHistory("assistant", message);
        return { type: "red-flag", flagId: redFlag, result, message, source: "llm+rule" };
      } catch { /* ignore unknown flag */ }
    }

    // If we have a confident situation (llm or local), propose it
    const suggested = llmSituation || (localSuggestions[0] && localSuggestions[0].score >= CONFIDENCE_THRESHOLD ? localSuggestions[0].id : null);
    const confidentLocal = localSuggestions[0] && localSuggestions[0].score >= CONFIDENCE_THRESHOLD && (!localSuggestions[1] || localSuggestions[0].score - localSuggestions[1].score >= MARGIN_THRESHOLD);

    if (llm.intent === "emergency") {
      // model says emergency but we didn't map a local flag: show safe urgent message + local suggestions
      const message = safeReply;
      pushHistory("assistant", message);
      return { type: "fallback", message, signals: mergedSignals, candidates: localSuggestions.map(s=>s.id), source: "llm" };
    }

    if (suggested && (llm.intent === "confirm_situation" || llm.intent === "ask_question" || confidentLocal || llm.intent === "give_orientation")) {
      const situation = SITUATIONS_BY_ID[suggested];
      if (situation) {
        pushHistory("assistant", safeReply);
        return { type: "suggest", situationId: suggested, confidence: Number(llm.confidence || 0) || (localSuggestions[0]?.score || 0), signals: mergedSignals, message: safeReply, source: "llm" };
      }
    }

    if (llm.intent === "clarify" && localSuggestions.length > 1) {
      pushHistory("assistant", safeReply);
      return { type: "clarify", candidates: localSuggestions.slice(0,3).map(s=>s.id), signals: mergedSignals, message: safeReply, source: "llm" };
    }

    // Generic conversational reply (gathering/refuse/clarify)
    pushHistory("assistant", safeReply);
    const fallbackCandidates = localSuggestions.slice(0, 3).map((s) => s.id);
    return {
      type: fallbackCandidates.length > 1 ? "clarify" : (fallbackCandidates.length === 1 ? "suggest" : "fallback"),
      candidates: fallbackCandidates.length > 1 ? fallbackCandidates : undefined,
      situationId: fallbackCandidates.length === 1 ? fallbackCandidates[0] : undefined,
      signals: mergedSignals,
      message: safeReply,
      source: "llm",
    };
  }

  // 5) Fallback local
  const local = localRespond(text);
  pushHistory("assistant", local.message);
  return { ...local, source: "local" };
}

function suggestSituationsSafe(text) {
  const ranked = classify(text);
  return ranked.slice(0, 3).map((r) => {
    const s = SITUATIONS_BY_ID[r.situationId];
    return s ? { id: s.id, title: s.title, score: r.score } : null;
  }).filter(Boolean);
}
