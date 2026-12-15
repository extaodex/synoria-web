/**
 * Netlify Function: /api/chat
 * Proxy vers l'API LLM. La clé est lue depuis l'env (jamais côté client).
 * On force un prompt système avec interdictions à CHAQUE requête.
 */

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

const BANNED = [
  /\b(tu as|vous avez|il s agit d|il s'agit d|c est une?|c'est une?)\b.{0,50}\b(infection|mycose|cancer|tumeur|kyste|fibrome|endometriose|ist\b|mst\b|grossesse extra|fausse couche|annexite|vaginose|cervicite|chlamydia|gonorrh)/i,
  /\b(cancer|tum(eu)?r|malin|maligne|metastase)\b/i,
  /\b(prends?|prenez|avale|utilise|applique|injecte|mets?|mettez)\b.{0,40}\b(medicament|comprime|gelule|antibiotique|antifongique|ibuprofene|paracetamol|amoxicilline|metronidazole|azithromycine|doxycycline|fluconazole|ovule|creme)\b/i,
  /\b(\d+\s?(mg|ml|g|cp|comprimes?|fois par jour|posologie|dose))\b/i,
  /\b(ordonnance|prescri[st]|traitement a prendre|automedication)\b/i,
  /\b(ce n est pas grave|pas grave|rien de grave|rassure toi|ne t inquiete pas|ne vous inquietez pas|aucun danger|pas de danger|aucun risque|pas de risque)\b/i,
  /\b(c est normal|c'est normal|tout a fait normal|rien d anormal|pas inquietant)\b/i,
  /\b(je te garantis|je vous garantis|a coup sur|certainement pas|c est sur que|tu n as pas|vous n avez pas)\b/i,
  /\b(c est a cause de|c'est a cause de|c est du a|provoque par|cela vient de)\b/i,
];

function isSafe(text) {
  const t = String(text || "");
  if (!t.trim()) return false;
  return !BANNED.some((re) => re.test(t));
}

function safeFallback() {
  return {
    reply: "Je ne peux pas poser de diagnostic ni donner de traitement. Décris-moi ce que tu ressens (où, depuis quand, quelle intensité) et je t'aiderai à choisir la démarche la plus prudente.",
    intent: "gathering",
    situation_id: null,
    extracted: {},
    red_flag: null,
    next_question_id: null,
    confidence: 0,
  };
}

function extractJson(text) {
  const raw = String(text || "").trim();
  try { return JSON.parse(raw); } catch {}
  const m = raw.match(/\{[\s\S]*\}/);
  if (m) { try { return JSON.parse(m[0]); } catch {} }
  return null;
}

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "Content-Type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Content-Type": "application/json",
};

exports.handler = async function handler(event) {
  if (event.httpMethod === "OPTIONS") return { statusCode: 204, headers: CORS, body: "" };
  if (event.httpMethod !== "POST") return { statusCode: 405, headers: CORS, body: JSON.stringify({ error: "Method not allowed" }) };

  const keys = (process.env.SYNORIA_LLM_KEYS || process.env.GEMINI_API_KEY || "").split(",").map((s) => s.trim()).filter(Boolean);
  if (!keys.length) return { statusCode: 200, headers: CORS, body: JSON.stringify({ ok: false, reason: "no_key", ...safeFallback() }) };

  let payload;
  try { payload = JSON.parse(event.body || "{}"); } catch { return { statusCode: 400, headers: CORS, body: JSON.stringify({ error: "bad json" }) }; }
  const userMessage = String(payload.message || "").slice(0, 1500);
  const history = Array.isArray(payload.history) ? payload.history.slice(-10) : [];
  const context = payload.context || {};

  const contents = [];
  for (const h of history) {
    const role = h.role === "assistant" ? "model" : "user";
    const text = String(h.content || "").slice(0, 800);
    if (text) contents.push({ role, parts: [{ text }] });
  }
  contents.push({ role: "user", parts: [{ text: `CONTEXTE_MOTEUR:\n${JSON.stringify(context).slice(0, 6000)}\n\nMESSAGE_UTILISATRICE:\n${userMessage}` }] });

  const model = process.env.SYNORIA_LLM_MODEL || "gemini-2.0-flash";
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;

  let lastErr = null;
  for (const key of keys) {
    try {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": key },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
          contents,
          generationConfig: { temperature: 0.4, maxOutputTokens: 500, responseMimeType: "application/json" },
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) { lastErr = json?.error?.message || `HTTP ${res.status}`; continue; }
      const text = (json?.candidates?.[0]?.content?.parts || []).map((p) => p.text || "").join("\n").trim();
      const parsed = extractJson(text) || {};
      const reply = String(parsed.reply || "").trim();
      if (!reply || !isSafe(reply)) {
        return { statusCode: 200, headers: CORS, body: JSON.stringify({ ok: true, guarded: true, ...safeFallback(), model }) };
      }
      return {
        statusCode: 200,
        headers: CORS,
        body: JSON.stringify({
          ok: true,
          guarded: false,
          model,
          reply,
          intent: String(parsed.intent || "gathering"),
          situation_id: parsed.situation_id || null,
          extracted: (parsed.extracted && typeof parsed.extracted === "object") ? parsed.extracted : {},
          red_flag: parsed.red_flag || null,
          next_question_id: parsed.next_question_id || null,
          confidence: Number(parsed.confidence || 0),
        }),
      };
    } catch (e) {
      lastErr = e.message;
    }
  }
  return { statusCode: 200, headers: CORS, body: JSON.stringify({ ok: false, reason: "llm_error", detail: String(lastErr || "error"), ...safeFallback() }) };
};
