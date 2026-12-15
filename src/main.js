/**
 * Point d'entrée SYNORIA.
 * IA en 1er plan pour la conversation (via /api/chat, clé côté serveur),
 * moteur de règles en autorité pour la décision d'orientation.
 * Toute sortie affichée passe par le vérificateur local.
 */

import { SITUATIONS_BY_ID } from "./content/situations.js";
import { LEVEL_INFO } from "./content/levels.js";
import { evaluate, nextQuestion, remainingQuestions } from "./engine/triage.js";
import { greeting, respond, resetConversation } from "./ai/assistant.js";
import { getLocalApiKey, setLocalApiKey, getLocalModel, setLocalModel } from "./ai/llm.js";
import { renderApp, appendChatMessage, appendChatActions, renderQuestion, renderResult, showTyping, hideTyping, setChatStatus } from "./ui/view.js";

const state = {
  currentSituationId: null,
  answers: {},
  busy: false,
};

function init() {
  const root = document.getElementById("app");
  if (!root) return;
  const ui = renderApp(root);
  resetConversation();
  appendChatMessage(ui.chatLog, "synoria", greeting());
  wireSettings(ui);

  ui.chatForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const text = ui.chatInput.value.trim();
    if (!text || state.busy) return;
    ui.chatInput.value = "";
    appendChatMessage(ui.chatLog, "user", text);
    await handleUserMessage(ui, text);
  });

  ui.chatInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      ui.chatForm.requestSubmit();
    }
  });

  ui.situationList.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-situation]");
    if (!btn) return;
    startSituation(ui, btn.dataset.situation);
  });

  const params = new URLSearchParams(location.hash.replace(/^#/, ""));
  const sid = params.get("situation");
  if (sid && SITUATIONS_BY_ID[sid]) startSituation(ui, sid);
}

async function handleUserMessage(ui, text) {
  state.busy = true;
  setChatStatus("SYNORIA répond...");
  showTyping(ui.chatLog);
  try {
    const engineVerdict = state.currentSituationId ? evaluate(SITUATIONS_BY_ID[state.currentSituationId], state.answers) : null;
    const action = await respond(text, {
      currentSituationId: state.currentSituationId,
      answers: state.answers,
      engineVerdict,
    });
    hideTyping();
    setChatStatus("");

    if (action.type === "red-flag") {
      appendChatMessage(ui.chatLog, "synoria", action.message);
      showResult(ui, action.result);
      return;
    }

    if (action.type === "suggest" && action.situationId) {
      appendChatMessage(ui.chatLog, "synoria", action.message);
      const s = SITUATIONS_BY_ID[action.situationId];
      if (s) {
        appendChatActions(ui.chatLog, [
          { label: `Commencer « ${s.title} »`, onClick: () => startSituation(ui, action.situationId, action.signals || {}) },
          { label: "Ce n'est pas ça", onClick: () => appendChatMessage(ui.chatLog, "synoria", "D'accord. Dis-moi ce qui ne correspond pas, ou choisis une situation dans la liste.") },
        ]);
      }
      return;
    }

    if (action.type === "clarify") {
      appendChatMessage(ui.chatLog, "synoria", action.message);
      const actions = (action.candidates || []).map((id) => {
        const s = SITUATIONS_BY_ID[id];
        return s ? { label: s.title, onClick: () => startSituation(ui, id, action.signals || {}) } : null;
      }).filter(Boolean);
      if (actions.length) appendChatActions(ui.chatLog, actions);
      return;
    }

    appendChatMessage(ui.chatLog, "synoria", action.message);
  } catch {
    hideTyping();
    setChatStatus("");
    appendChatMessage(ui.chatLog, "synoria", "Je n'arrive pas à répondre pour le moment. Tu peux choisir une situation dans la liste, ou réessayer.");
  } finally {
    state.busy = false;
  }
}

function startSituation(ui, situationId, prefillSignals = {}) {
  const situation = SITUATIONS_BY_ID[situationId];
  if (!situation) return;
  state.currentSituationId = situationId;
  state.answers = {};
  for (const q of situation.questions) {
    const v = prefillSignals[q.id];
    if (v && q.options.some((o) => o.value === v)) state.answers[q.id] = v;
  }
  appendChatMessage(ui.chatLog, "synoria", `D'accord. On va regarder ensemble « ${situation.title.toLowerCase()} ». Je te pose quelques questions simples.`);
  ui.questionPanel.innerHTML = "";
  ui.resultPanel.innerHTML = "";
  step(ui);
  ui.questionPanel.scrollIntoView({ behavior: "smooth", block: "nearest" });
}

function step(ui) {
  const situation = SITUATIONS_BY_ID[state.currentSituationId];
  if (!situation) return;
  const q = nextQuestion(situation, state.answers);
  if (!q) {
    const result = evaluate(situation, state.answers);
    showResult(ui, result);
    ui.questionPanel.innerHTML = "";
    announceResult(ui, result);
    return;
  }
  const total = situation.questions.length;
  const index = total - remainingQuestions(situation, state.answers).length;
  renderQuestion(ui.questionPanel, situation, q, index, total, onAnswer, onBack);

  function onAnswer(questionId, value) {
    state.answers[questionId] = value;
    const result = evaluate(situation, state.answers);
    const isUrgent = result.level === "urgence";
    const answeredAll = remainingQuestions(situation, state.answers).length === 0;
    if (isUrgent || answeredAll) {
      showResult(ui, result);
      ui.questionPanel.innerHTML = "";
      announceResult(ui, result);
      return;
    }
    step(ui);
  }

  function onBack() {
    const answered = situation.questions.filter((qq) => state.answers[qq.id] !== undefined);
    const last = answered[answered.length - 1];
    if (last) delete state.answers[last.id];
    step(ui);
  }
}

function showResult(ui, result) {
  const info = LEVEL_INFO[result.level] || LEVEL_INFO.consultation;
  renderResult(ui.resultPanel, result, info, () => {
    if (state.currentSituationId) startSituation(ui, state.currentSituationId);
  });
}

function announceResult(ui, result) {
  const info = LEVEL_INFO[result.level];
  const msg = `D'après tes réponses, l'orientation la plus prudente est : ${info.label}. ${result.reason}${result.delay ? " Délai : " + result.delay : ""} Je ne pose pas de diagnostic ; si ça s'aggrave ou si un signe de danger apparaît, va aux urgences.`;
  appendChatMessage(ui.chatLog, "synoria", msg);
}

function wireSettings(ui) {
  const refresh = () => {
    const hasKey = !!getLocalApiKey();
    if (ui.modeBadge) ui.modeBadge.textContent = hasKey ? "IA active (clé locale) • règles de sécurité" : "IA assistée • règles de sécurité";
    if (ui.settingsStatus) ui.settingsStatus.textContent = hasKey ? "Une clé est enregistrée dans ce navigateur. Le mode IA sera utilisé (avec repli local si erreur)." : "Aucune clé enregistrée. Le site utilisera le serveur /api/chat si disponible, sinon le mode local.";
    if (ui.modelInput && !ui.modelInput.value) ui.modelInput.value = getLocalModel();
  };
  ui.settingsBtn?.addEventListener("click", () => {
    ui.settingsPanel?.classList.toggle("hidden");
    if (ui.apiKeyInput) ui.apiKeyInput.value = getLocalApiKey() ? "********" : "";
    if (ui.modelInput) ui.modelInput.value = getLocalModel();
    refresh();
  });
  ui.saveKeyBtn?.addEventListener("click", () => {
    const val = (ui.apiKeyInput?.value || "").trim();
    const model = (ui.modelInput?.value || "").trim() || "gemini-2.0-flash";
    if (val && val !== "********") setLocalApiKey(val);
    setLocalModel(model);
    refresh();
    if (ui.settingsStatus) ui.settingsStatus.textContent = "Enregistré. Les prochains messages utiliseront le mode IA.";
  });
  ui.clearKeyBtn?.addEventListener("click", () => {
    setLocalApiKey("");
    if (ui.apiKeyInput) ui.apiKeyInput.value = "";
    refresh();
  });
  refresh();
}

document.addEventListener("DOMContentLoaded", init);
