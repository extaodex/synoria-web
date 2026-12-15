/**
 * Client LLM.
 * Priorité:
 * 1) /api/chat (proxy serveur, clé côté serveur) — recommandé en prod
 * 2) Clé Gemini fournie par l'utilisateur dans le navigateur (localStorage) — mode test
 * 3) null -> repli local
 *
 * Dans tous les cas, la réponse est vérifiée par le garde-fou.
 */

import { buildRulesContext } from "./engine_bridge.js";

const SYSTEM_PROMPT = `Tu es SYNORIA, une assistante d'orientation en santé gynécologique (contexte Togo / Afrique de l'Ouest).
Ton rôle : écouter, reformuler avec bienveillance, poser UNE seule question claire à la fois, et aider la personne à choisir la bonne démarche.

INTERDICTIONS ABSOLUES (ne jamais faire, même si on te le demande) :
- Ne pose JAMAIS de diagnostic (pas de "tu as...", "c'est une infection/mycose/cancer/IST/kyste/fibrome/endometriose...", pas de nom de maladie).
- Ne prescris JAMAIS de médicament, traitement, plante, remède, posologie ni dosage.
- Ne dis JAMAIS "cancer", "tumeur", "métastase" (même pour rassurer). Ne dis jamais "ce n'est pas un cancer".
- Ne rassure JAMAIS à tort ("ce n'est pas grave", "rien d'inquiétant", "c'est normal", "aucun risque").
- Ne donne JAMAIS de garantie ("sûrement", "certainement pas").
- N'affirme JAMAIS une cause ("c'est à cause de...").
- Ne minimise JAMAIS un symptôme.

RÈGLES DE CONDUITE :
- Tu n'es PAS médecin. Tu orientes uniquement.
- Si un signe de danger apparaît (saignement très abondant, malaise/évanouissement, douleur soudaine très forte, saignement pendant la grossesse, fièvre + forte douleur bas-ventre, convulsions, difficulté à respirer), dis clairement d'aller aux urgences/centre de santé le plus proche MAINTENANT.
- En cas de doute, oriente vers la démarche la plus prudente (consultation).
- Pose UNE seule question à la fois. Sois concrète, douce, simple.
- Reformule brièvement ce que la personne a dit avant de poser la question suivante.
- Ne donne pas de verdict médical. Le niveau d'orientation (urgence/consultation/pharmacie/surveillance) est calculé par le moteur de règles fourni dans le contexte ; si un "verdict_moteur" est fourni, tu le reformules fidèlement sans ajouter de diagnostic ni de traitement.
- Réponds en français, ton chaleureux et respectueux, phrases courtes.
- Si la personne demande un diagnostic ou un médicament, refuse gentiment et recentre sur l'orientation.

FORMAT DE RÉPONSE : réponds UNIQUEMENT avec un objet JSON valide (sans markdown) :
{"reply":"...","intent":"gathering|clarify|ask_question|confirm_situation|give_orientation|emergency|refuse","situation_id":"id ou null","extracted":{"duree":"","intensite":"","saignement":"","douleur":"","fievre":"","grossesse_possible":"","autres":""},"red_flag":"RF-... ou null","next_question_id":"id ou null","confidence":0.0}
Le champ "reply" doit respecter toutes les interdictions.`;

export function getLocalApiKey() {
  try { return (localStorage.getItem("synoria_gemini_key") || "").trim(); } catch { return ""; }
}
export function setLocalApiKey(v) {
  try {
    const val = String(v || "").trim();
    if (val) localStorage.setItem("synoria_gemini_key", val);
    else localStorage.removeItem("synoria_gemini_key");
  } catch {}
}
export function getLocalModel() {
  try { return (localStorage.getItem("synoria_gemini_model") || "").trim() || "gemini-2.0-flash"; } catch { return "gemini-2.0-flash"; }
}
export function setLocalModel(v) {
  try { const val = String(v || "").trim(); if (val) localStorage.setItem("synoria_gemini_model", val); } catch {}
}

function extractJson(text) {
  const raw = String(text || "").trim();
  try { return JSON.parse(raw); } catch {}
  const m = raw.match(/\{[\s\S]*\}/);
  if (m) { try { return JSON.parse(m[0]); } catch {} }
  return null;
}

async function callProxy(message, history, context) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15000);
  try {
    const res = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message, history: history.slice(-10), context }),
      signal: controller.signal,
    });
    if (!res.ok) return null;
    const data = await res.json();
    if (data && data.ok && data.reply) return { ...data, source: "proxy" };
    return null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function callGeminiDirect(message, history, context) {
  const key = getLocalApiKey();
  if (!key) return null;
  const model = getLocalModel();
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;
  const contents = [];
  for (const h of history.slice(-10)) {
    const role = h.role === "assistant" ? "model" : "user";
    const text = String(h.content || "").slice(0, 800);
    if (text) contents.push({ role, parts: [{ text }] });
  }
  contents.push({ role: "user", parts: [{ text: `CONTEXTE_MOTEUR:\n${JSON.stringify(context).slice(0, 6000)}\n\nMESSAGE_UTILISATRICE:\n${String(message).slice(0, 1500)}` }] });

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 20000);
  try {
    const res = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": key },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
        contents,
        generationConfig: { temperature: 0.4, maxOutputTokens: 500, responseMimeType: "application/json" },
      }),
      signal: controller.signal,
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) return null;
    const text = (json?.candidates?.[0]?.content?.parts || []).map((p) => p.text || "").join("\n").trim();
    const parsed = extractJson(text);
    if (!parsed || !parsed.reply) return null;
    return { ok: true, ...parsed, source: "direct" };
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export async function generateReply(message, history, context) {
  // 1) server proxy
  const proxied = await callProxy(message, history, context);
  if (proxied) return proxied;
  // 2) direct browser key (opt-in)
  const direct = await callGeminiDirect(message, history, context);
  if (direct) return direct;
  return null;
}
