/**
 * Point d'entrée SYNORIA.
 * Câble : UI <-> assistante (NLU) <-> moteur de triage <-> vérificateur.
 * Aucune donnée ne quitte le navigateur.
 */

import { SITUATIONS_BY_ID } from "./content/situations.js";
import { LEVEL_INFO } from "./content/levels.js";
import { evaluate, nextQuestion, remainingQuestions } from "./engine/triage.js";
import { greeting, respond } from "./ai/assistant.js";
import { renderApp, appendChatMessage, appendChatActions, renderQuestion, renderResult } from "./ui/view.js";

const state = {
  currentSituationId: null,
  answers: {},
};

function init() {
  const root = document.getElementById("app");
  if (!root) return;
  const ui = renderApp(root);

  // Greeting
  appendChatMessage(ui.chatLog, "luna", greeting());

  // Chat submit
  ui.chatForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const text = ui.chatInput.value.trim();
    if (!text) return;
    ui.chatInput.value = "";
    appendChatMessage(ui.chatLog, "user", text);
    handleUserMessage(ui, text);
  });

  // Situation cards
  ui.situationList.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-situation]");
    if (!btn) return;
    startSituation(ui, btn.dataset.situation);
  });

  // Deep-link via hash (#situation=...)
  const params = new URLSearchParams(location.hash.replace(/^#/, ""));
  const sid = params.get("situation");
  if (sid && SITUATIONS_BY_ID[sid]) startSituation(ui, sid);
}

function handleUserMessage(ui, text) {
  const action = respond(text);

  if (action.type === "red-flag") {
    appendChatMessage(ui.chatLog, "luna", action.message);
    showResult(ui, action.result);
    return;
  }

  if (action.type === "suggest") {
    appendChatMessage(ui.chatLog, "luna", action.message);
    appendChatActions(ui.chatLog, [
      { label: `Commencer « ${SITUATIONS_BY_ID[action.situationId].title} »`, onClick: () => startSituation(ui, action.situationId, action.signals || {}) },
      { label: "Choisir une autre situation", onClick: () => scrollToSituations() },
    ]);
    return;
  }

  if (action.type === "clarify") {
    appendChatMessage(ui.chatLog, "luna", action.message);
    const actions = (action.candidates || []).map((id) => {
      const s = SITUATIONS_BY_ID[id];
      if (!s) return null;
      return { label: s.title, onClick: () => startSituation(ui, id, action.signals || {}) };
    }).filter(Boolean);
    if (actions.length) appendChatActions(ui.chatLog, actions);
    return;
  }

  appendChatMessage(ui.chatLog, "luna", action.message);
}

function scrollToSituations() {
  document.getElementById("situations-title")?.scrollIntoView({ behavior: "smooth", block: "start" });
}

function startSituation(ui, situationId, prefillSignals = {}) {
  const situation = SITUATIONS_BY_ID[situationId];
  if (!situation) return;
  state.currentSituationId = situationId;
  // Only prefill signals that match known question ids and option values
  state.answers = {};
  for (const q of situation.questions) {
    const v = prefillSignals[q.id];
    if (v && q.options.some((o) => o.value === v)) state.answers[q.id] = v;
  }

  appendChatMessage(ui.chatLog, "luna", `D'accord. On va regarder « ${situation.title.toLowerCase()} ». Réponds simplement aux questions.`);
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
    return;
  }

  const total = situation.questions.length;
  const index = total - remainingQuestions(situation, state.answers).length;
  renderQuestion(ui.questionPanel, situation, q, index, total, onAnswer, onBack);

  function onAnswer(questionId, value) {
    state.answers[questionId] = value;
    // Re-evaluate early: if an urgency is already determined, show it immediately.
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
    // remove last answered question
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
  const msg = `Orientation recommandée : ${info.label}. ${result.reason}${result.delay ? " Délai : " + result.delay : ""}`;
  appendChatMessage(ui.chatLog, "luna", msg);
}

document.addEventListener("DOMContentLoaded", init);
