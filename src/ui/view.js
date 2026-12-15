/**
 * Rendu UI (DOM) — sans dépendance.
 * Toutes les sorties utilisateur passent par du texte échappé (textContent).
 */

import { LEVEL_INFO } from "../content/levels.js";
import { SITUATIONS } from "../content/situations.js";
import { MEDICAL_DISCLAIMER, VALIDATION_NOTICE, EMERGENCY_NOTICE, PRIVACY_NOTICE, EMERGENCY_NUMBERS, WHEN_TO_GO_NOW, AI_NOTICE } from "../content/disclaimers.js";

export function el(tag, attrs = {}, children = []) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === "class") node.className = v;
    else if (k === "text") node.textContent = v;
    else if (k === "html") node.innerHTML = v; // only for trusted static strings
    else if (k.startsWith("on") && typeof v === "function") node.addEventListener(k.slice(2).toLowerCase(), v);
    else if (k === "dataset") Object.assign(node.dataset, v);
    else if (v !== false && v != null) node.setAttribute(k, v === true ? "" : v);
  }
  for (const child of [].concat(children)) {
    if (child == null) continue;
    node.append(child.nodeType ? child : document.createTextNode(String(child)));
  }
  return node;
}

export function renderApp(root) {
  root.innerHTML = "";
  const shell = el("div", { class: "app-shell" }, [
    el("a", { class: "skip-link", href: "#main" , text: "Aller au contenu" }),
    renderHeader(),
    el("main", { id: "main", class: "main", tabindex: "-1" }, [
      renderHero(),
      renderAlertBanner(),
      el("section", { class: "layout", "aria-label": "Assistante et parcours" }, [
        renderChatPanel(),
        renderSituationsPanel(),
      ]),
      renderEmergencyPanel(),
      renderFooter(),
    ]),
  ]);
  root.append(shell);
  return {
    chatLog: shell.querySelector("#chat-log"),
    chatForm: shell.querySelector("#chat-form"),
    chatInput: shell.querySelector("#chat-input"),
    chatSend: shell.querySelector("#chat-send"),
    situationList: shell.querySelector("#situation-list"),
    resultPanel: shell.querySelector("#result-panel"),
    questionPanel: shell.querySelector("#question-panel"),
    settingsBtn: shell.querySelector("#settings-btn"),
    settingsPanel: shell.querySelector("#settings-panel"),
    apiKeyInput: shell.querySelector("#api-key-input"),
    modelInput: shell.querySelector("#model-input"),
    saveKeyBtn: shell.querySelector("#save-key-btn"),
    clearKeyBtn: shell.querySelector("#clear-key-btn"),
    settingsStatus: shell.querySelector("#settings-status"),
    modeBadge: shell.querySelector("#mode-badge"),
  };
}

function renderHeader() {
  return el("header", { class: "site-header" }, [
    el("div", { class: "brand" }, [
      el("img", { src: "public/favicon.svg", alt: "", class: "brand-mark", width: "40", height: "40", "aria-hidden": "true" }),
      el("div", {}, [
        el("p", { class: "brand-name", text: "SYNORIA" }),
        el("p", { class: "brand-tag", text: "Triage gynécologique — Togo & Afrique de l'Ouest" }),
      ]),
    ]),
    el("p", { class: "header-pill", text: "Orientation, pas diagnostic" }),
  ]);
}

function renderHero() {
  return el("section", { class: "hero" }, [
    el("p", { class: "eyebrow", text: "Savoir s'orienter, au bon moment" }),
    el("h1", { class: "hero-title", text: "Un signe inhabituel ? On t'aide à choisir la bonne démarche." }),
    el("p", { class: "hero-lead", text: MEDICAL_DISCLAIMER }),
    el("p", { class: "hero-privacy", text: PRIVACY_NOTICE }),
    el("p", { class: "hero-privacy", text: AI_NOTICE }),
  ]);
}

function renderAlertBanner() {
  return el("div", { class: "alert-banner", role: "note" }, [
    el("strong", { text: "Important. " }),
    el("span", { text: EMERGENCY_NOTICE }),
  ]);
}

function renderChatPanel() {
  return el("section", { class: "panel panel-chat", "aria-labelledby": "chat-title" }, [
    el("div", { class: "panel-head" }, [
      el("div", {}, [
        el("p", { class: "eyebrow", text: "Assistante SYNORIA" }),
        el("h2", { id: "chat-title", class: "panel-title", text: "Parle à SYNORIA" }),
        el("p", { class: "panel-sub", text: "Explique ce que tu ressens avec tes mots. SYNORIA te répond, te pose des questions, puis te propose l'orientation la plus prudente. La décision d'orientation est calculée par des règles de sécurité." }),
      ]),
      el("span", { class: "badge badge-safe", id: "mode-badge", text: "IA assistée • règles de sécurité" }),
    ]),
    el("div", { id: "chat-log", class: "chat-log", role: "log", "aria-live": "polite", "aria-relevant": "additions" }),
    el("div", { id: "chat-status", class: "chat-status", "aria-live": "polite" }),
    el("div", { id: "settings-panel", class: "settings-panel hidden" }, [
      el("p", { class: "settings-title", text: "Mode IA (optionnel, pour test)" }),
      el("p", { class: "settings-note", text: "Sans serveur, tu peux coller une clé Gemini ici pour tester le mode conversation IA. La clé reste dans ce navigateur (localStorage) et les messages sont envoyés à l'API Gemini. N'utilise pas une clé sensible sur un appareil partagé." }),
      el("label", { class: "settings-label", for: "api-key-input", text: "Clé API Gemini" }),
      el("input", { id: "api-key-input", class: "chat-input", type: "password", autocomplete: "off", placeholder: "Coller une clé API (test)" }),
      el("label", { class: "settings-label", for: "model-input", text: "Modèle" }),
      el("input", { id: "model-input", class: "chat-input", type: "text", value: "gemini-2.0-flash", placeholder: "gemini-2.0-flash" }),
      el("div", { class: "settings-actions" }, [
        el("button", { type: "button", class: "btn btn-primary btn-small", id: "save-key-btn", text: "Enregistrer" }),
        el("button", { type: "button", class: "btn btn-ghost btn-small", id: "clear-key-btn", text: "Retirer la clé" }),
      ]),
      el("p", { id: "settings-status", class: "settings-note" }),
    ]),
    el("form", { id: "chat-form", class: "chat-form" }, [
      el("label", { class: "sr-only", for: "chat-input", text: "Décris ce que tu ressens" }),
      el("textarea", { id: "chat-input", class: "chat-input chat-textarea", rows: "2", autocomplete: "off", maxlength: "1200", placeholder: "Ex : depuis hier j'ai des douleurs en bas du ventre et un peu de fièvre..." }),
      el("button", { type: "submit", id: "chat-send", class: "btn btn-primary", text: "Envoyer" }),
    ]),
    el("p", { class: "chat-note", text: "SYNORIA peut se tromper dans la compréhension, mais elle ne pose pas de diagnostic et n'indique pas de médicament. En cas de danger, va aux urgences." }),
  ]);
}

function renderSituationsPanel() {
  const list = el("div", { id: "situation-list", class: "situation-list" });
  for (const s of SITUATIONS) {
    list.append(el("button", {
      type: "button",
      class: "situation-card",
      dataset: { situation: s.id },
      "aria-label": `Ouvrir le parcours : ${s.title}`,
    }, [
      el("span", { class: "situation-icon", "aria-hidden": "true", text: iconFor(s.icon) }),
      el("span", { class: "situation-body" }, [
        el("span", { class: "situation-title", text: s.title }),
        el("span", { class: "situation-sub", text: s.subtitle }),
      ]),
      el("span", { class: "situation-arrow", "aria-hidden": "true", text: "→" }),
    ]));
  }

  return el("section", { class: "panel panel-situations", "aria-labelledby": "situations-title" }, [
    el("div", { class: "panel-head" }, [
      el("div", {}, [
        el("p", { class: "eyebrow", text: "Parcours guidé" }),
        el("h2", { id: "situations-title", class: "panel-title", text: "Ou choisis une situation" }),
        el("p", { class: "panel-sub", text: "Tu peux aussi choisir directement un parcours. Les questions restent simples et l'orientation est calculée par les règles." }),
      ]),
    ]),
    list,
    el("div", { id: "question-panel", class: "question-panel", "aria-live": "polite" }),
    el("div", { id: "result-panel", class: "result-panel", "aria-live": "polite" }),
  ]);
}

function renderEmergencyPanel() {
  const numbers = el("ul", { class: "number-list" },
    EMERGENCY_NUMBERS.map((n) => el("li", { class: "number-item" }, [
      el("span", { class: "number-label", text: n.label }),
      el("strong", { class: "number-value", text: n.number }),
      el("span", { class: "number-note", text: n.note }),
    ]))
  );
  const flags = el("ul", { class: "flag-list" },
    WHEN_TO_GO_NOW.map((t) => el("li", { text: t }))
  );
  return el("section", { class: "panel panel-emergency", "aria-labelledby": "emergency-title" }, [
    el("p", { class: "eyebrow", text: "Urgence" }),
    el("h2", { id: "emergency-title", class: "panel-title", text: "Quand aller tout de suite ?" }),
    el("div", { class: "emergency-grid" }, [
      el("div", {}, [el("h3", { class: "subhead", text: "Va maintenant si :" }), flags]),
      el("div", {}, [el("h3", { class: "subhead", text: "Numéros utiles (à confirmer localement)" }), numbers]),
    ]),
  ]);
}

function renderFooter() {
  return el("footer", { class: "site-footer" }, [
    el("p", { text: MEDICAL_DISCLAIMER }),
    el("p", { class: "footer-muted", text: VALIDATION_NOTICE }),
    el("p", { class: "footer-muted", text: "Sources : OMS, NICE, IARC/OMS (Globocan 2024), autorités sanitaires togolaises — voir RECHERCHES.txt (versions 2024+)." }),
  ]);
}

function iconFor(name) {
  const map = { droplet: "●", calendar: "▦", heart: "♡", clock: "◷", wave: "≈", leaf: "❧", shield: "◈", circle: "○", siren: "▲" };
  return map[name] || "•";
}

export function appendChatMessage(log, role, text) {
  const item = el("div", { class: `msg msg-${role}` }, [
    el("p", { class: "msg-role", text: role === "user" ? "Toi" : "SYNORIA" }),
    el("p", { class: "msg-text", text }),
  ]);
  log.append(item);
  log.scrollTop = log.scrollHeight;
  return item;
}

export function appendChatActions(log, actions) {
  const wrap = el("div", { class: "msg-actions" });
  for (const action of actions) {
    wrap.append(el("button", { type: "button", class: "btn btn-ghost btn-small", dataset: action.dataset || {}, text: action.label, onClick: action.onClick }));
  }
  log.append(wrap);
  log.scrollTop = log.scrollHeight;
  return wrap;
}

export function showTyping(log) {
  const item = el("div", { class: "msg msg-synoria msg-typing", id: "typing-indicator" }, [
    el("p", { class: "msg-role", text: "SYNORIA" }),
    el("p", { class: "msg-text", text: "Je réfléchis..." }),
  ]);
  log.append(item);
  log.scrollTop = log.scrollHeight;
  return item;
}

export function hideTyping() {
  document.getElementById("typing-indicator")?.remove();
}

export function setChatStatus(text) {
  const node = document.getElementById("chat-status");
  if (node) node.textContent = text || "";
}

export function renderQuestion(panel, situation, question, index, total, onAnswer, onBack) {
  panel.innerHTML = "";
  const card = el("div", { class: "question-card" }, [
    el("div", { class: "question-meta" }, [
      el("span", { class: "question-situation", text: situation.title }),
      el("span", { class: "question-progress", text: `Question ${index + 1} sur ${total}` }),
    ]),
    el("div", { class: "progress-track", role: "progressbar", "aria-valuemin": "0", "aria-valuemax": String(total), "aria-valuenow": String(index), "aria-label": "Progression du questionnaire" }, [
      el("div", { class: "progress-bar", style: `width:${Math.round(((index) / total) * 100)}%` }),
    ]),
    el("h3", { class: "question-text", text: question.text }),
    el("div", { class: "options" },
      question.options.map((opt) => el("button", {
        type: "button",
        class: "option-btn",
        text: opt.label,
        onClick: () => onAnswer(question.id, opt.value),
      }))
    ),
    el("div", { class: "question-nav" }, [
      index > 0 ? el("button", { type: "button", class: "btn btn-ghost btn-small", text: "← Retour", onClick: onBack }) : el("span", {}),
      el("button", { type: "button", class: "btn btn-ghost btn-small", text: "Fermer le parcours", onClick: () => { panel.innerHTML = ""; } }),
    ]),
  ]);
  panel.append(card);
  card.querySelector(".option-btn")?.focus();
}

export function renderResult(panel, result, levelInfo, onRestart) {
  panel.innerHTML = "";
  const tone = levelInfo.tone || "info";
  const card = el("div", { class: `result-card tone-${tone}` }, [
    el("p", { class: "eyebrow", text: "Orientation recommandée" }),
    el("h3", { class: "result-level", text: levelInfo.label }),
    el("p", { class: "result-short", text: levelInfo.short }),
    el("p", { class: "result-reason", text: result.reason }),
    result.delay ? el("p", { class: "result-delay", text: `Délai conseillé : ${result.delay}` }) : null,
    el("div", { class: "result-caution" }, [
      el("p", { text: "Cette orientation ne remplace pas un avis médical. En cas d'aggravation, de malaise, ou d'un signe de danger, va aux urgences." }),
    ]),
    el("div", { class: "result-actions" }, [
      el("button", { type: "button", class: "btn btn-primary", text: "Recommencer", onClick: onRestart }),
      el("a", { class: "btn btn-ghost", href: "#emergency-title", text: "Voir les signes d'urgence" }),
    ]),
    el("p", { class: "result-meta", text: "Réponse générée par des règles fixes à partir de tes réponses. Aucune donnée envoyée." }),
  ]);
  panel.append(card);
  card.scrollIntoView({ behavior: "smooth", block: "nearest" });
}
