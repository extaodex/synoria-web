import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

import { SITUATIONS, SITUATIONS_BY_ID } from "../src/content/situations.js";
import { REFERENCES, REFERENCES_BY_ID, isRecentEnough, MIN_REFERENCE_DATE, referenceDate } from "../src/content/references.js";
import { LEVEL, SEVERITY } from "../src/content/levels.js";
import { evaluate, matches, nextQuestion, remainingQuestions, applySafetyFloor, ABSOLUTE_RED_FLAGS, redFlagResult } from "../src/engine/triage.js";
import { classify, detectRedFlags, normalize, extractSignals } from "../src/ai/nlu.js";
import { checkOutput, isSafe } from "../src/ai/verifier.js";
import { buildRulesContext, computeVerdict } from "../src/ai/engine_bridge.js";
import { SYSTEM_PROMPT } from "../src/ai/prompt.js";

const ROOT = path.resolve(import.meta.dirname, "..");
const read = (p) => fs.readFileSync(path.join(ROOT, p), "utf8");

// --- References ---

test("all references have a version >= 2024", () => {
  assert.ok(REFERENCES.length >= 10);
  for (const ref of REFERENCES) {
    assert.ok(isRecentEnough(ref), `${ref.id} too old: ${referenceDate(ref)}`);
    assert.ok(referenceDate(ref) >= MIN_REFERENCE_DATE, `${ref.id} < ${MIN_REFERENCE_DATE}`);
    assert.match(ref.url, /^https:\/\//, `${ref.id} url`);
  }
});

test("RECHERCHES.txt exists and mentions every reference id and key domains", () => {
  const txt = read("RECHERCHES.txt");
  for (const ref of REFERENCES) {
    assert.match(txt, new RegExp(`\\b${ref.id}\\b`), `missing ${ref.id} in RECHERCHES.txt`);
  }
  for (const token of ["2024", "2025", "2026", "WHO", "NICE", "IARC"]) {
    assert.ok(txt.includes(token), `missing token ${token}`);
  }
});

// --- Situations structure ---

test("at least 10 situations, each with valid structure", () => {
  assert.ok(SITUATIONS.length >= 10);
  const ids = new Set();
  for (const s of SITUATIONS) {
    assert.ok(s.id, "missing id");
    assert.ok(!ids.has(s.id), `duplicate id ${s.id}`);
    ids.add(s.id);
    assert.ok(s.title && s.subtitle, `${s.id} missing title/subtitle`);
    assert.ok(Array.isArray(s.questions) && s.questions.length >= 3 && s.questions.length <= 5, `${s.id} bad question count`);
    assert.ok(Array.isArray(s.rules) && s.rules.length >= 3, `${s.id} missing rules`);
    assert.ok(s.default && s.default.level && s.default.reason, `${s.id} missing default`);
    assert.ok(Array.isArray(s.refs) && s.refs.length > 0, `${s.id} missing refs`);
    for (const refId of s.refs) {
      assert.ok(REFERENCES_BY_ID[refId], `${s.id} unknown ref ${refId}`);
    }
    const qIds = new Set();
    for (const q of s.questions) {
      assert.ok(q.id && q.text && Array.isArray(q.options) && q.options.length >= 2, `${s.id}.${q.id} bad question`);
      assert.ok(!qIds.has(q.id), `${s.id} duplicate question ${q.id}`);
      qIds.add(q.id);
      for (const opt of q.options) {
        assert.ok(typeof opt.value === "string" && opt.label, `${s.id}.${q.id} bad option`);
      }
    }
    for (const r of s.rules) {
      assert.ok(r.id && r.level && r.reason && r.when, `${s.id} bad rule`);
      assert.ok(SEVERITY[r.level], `${s.id}.${r.id} unknown level ${r.level}`);
      for (const k of Object.keys(r.when)) {
        assert.ok(qIds.has(k), `${s.id}.${r.id} references unknown question ${k}`);
      }
      assert.ok(isSafe(r.reason), `${s.id}.${r.id} unsafe reason: ${r.reason}`);
    }
    assert.ok(isSafe(s.default.reason), `${s.id} unsafe default reason`);
  }
});

test("every situation has a safe escalation level", () => {
  for (const s of SITUATIONS) {
    const levels = new Set(s.rules.map((r) => r.level));
    levels.add(s.default.level);
    assert.ok(levels.has(LEVEL.CONSULTATION) || levels.has(LEVEL.URGENCE), `${s.id} has no safe escalation`);
  }
});

// --- Engine ---

test("matches respects exact and array conditions", () => {
  assert.equal(matches({ a: "oui" }, { a: "oui" }), true);
  assert.equal(matches({ a: "oui" }, { a: "non" }), false);
  assert.equal(matches({ a: ["oui", "peut-etre"] }, { a: "peut-etre" }), true);
  assert.equal(matches({ a: "oui", b: "non" }, { a: "oui", b: "non" }), true);
  assert.equal(matches({ a: "oui" }, {}), false);
});

test("safety floor escalates unknown answers to at least consultation", () => {
  assert.equal(applySafetyFloor(LEVEL.SURVEILLANCE, { x: "sais-pas" }), LEVEL.CONSULTATION);
  assert.equal(applySafetyFloor(LEVEL.PHARMACIE, { x: "sais-pas" }), LEVEL.CONSULTATION);
  assert.equal(applySafetyFloor(LEVEL.URGENCE, { x: "sais-pas" }), LEVEL.URGENCE);
  assert.equal(applySafetyFloor(LEVEL.SURVEILLANCE, { x: "non" }), LEVEL.SURVEILLANCE);
});

test("evaluate returns default when no rule matches", () => {
  const s = SITUATIONS_BY_ID["brulures-urinaires"];
  const r = evaluate(s, { fievre: "non", dos: "non", sang: "non", grossesse: "non", recidive: "non" });
  assert.equal(r.level, LEVEL.PHARMACIE);
  assert.equal(r.situationId, s.id);
});

test("evaluate applies most severe matching rule (first match wins) and never down-grades", () => {
  const s = SITUATIONS_BY_ID["saignement-abondant"];
  const r = evaluate(s, { depuis: "moins-24h", protection: "1h", caillots: "non", faiblesse: "non", grossesse: "non" });
  assert.equal(r.level, LEVEL.URGENCE);
  assert.equal(r.ruleId, "S1-R1");
});

test("evaluate escalates on unknown (safety floor)", () => {
  const s = SITUATIONS_BY_ID["demangeaisons-vulve"];
  const r = evaluate(s, { pertes: "oui", plaies: "sais-pas", frequence: "premiere", diabete: "non" });
  assert.ok(SEVERITY[r.level] >= SEVERITY[LEVEL.CONSULTATION]);
  assert.equal(applySafetyFloor(LEVEL.SURVEILLANCE, { x: "sais-pas" }), LEVEL.CONSULTATION);
});

test("pregnancy bleeding is always urgence", () => {
  const s = SITUATIONS_BY_ID["grossesse-saignement"];
  const r = evaluate(s, { enceinte: "oui", stade: "t1", abondance: "traces", douleur: "non", malaise: "non" });
  assert.equal(r.level, LEVEL.URGENCE);
});

test("postmenopausal bleeding is at least consultation (not surveillance)", () => {
  const s = SITUATIONS_BY_ID["saignement-apres-menopause"];
  const r = evaluate(s, { duree: "plus-12", abondance: "traces", douleur: "non", traitement: "non" });
  assert.ok(SEVERITY[r.level] >= SEVERITY[LEVEL.CONSULTATION]);
});

test("breast lump never returns surveillance as final recommendation", () => {
  const s = SITUATIONS_BY_ID["masse-sein"];
  const r = evaluate(s, { depuis: "moins-2sem", grossit: "non", peau: "non", douleur: "non", famille: "non" });
  assert.ok(SEVERITY[r.level] >= SEVERITY[LEVEL.CONSULTATION]);
});

test("nextQuestion/remainingQuestions progress correctly", () => {
  const s = SITUATIONS_BY_ID["retard-regles"];
  assert.equal(remainingQuestions(s, {}).length, s.questions.length);
  assert.equal(nextQuestion(s, {}).id, s.questions[0].id);
  const partial = { [s.questions[0].id]: "negatif" };
  assert.equal(remainingQuestions(s, partial).length, s.questions.length - 1);
});

// --- Red flags ---

test("absolute red flags are defined and return urgence", () => {
  assert.ok(ABSOLUTE_RED_FLAGS.length >= 5);
  for (const f of ABSOLUTE_RED_FLAGS) {
    const r = redFlagResult(f.id);
    assert.equal(r.level, LEVEL.URGENCE);
    assert.ok(r.reason.length > 10);
  }
});

// --- NLU ---

test("normalize strips accents/case/punctuation", () => {
  assert.equal(normalize("  Règles très  ABONDANTES ! "), "regles tres abondantes");
});

test("classify detects common situations", () => {
  const cases = [
    ["j'ai des règles très abondantes avec des caillots", "saignement-abondant"],
    ["je saigne entre mes règles", "saignement-entre-regles"],
    ["je saigne après les rapports sexuels", "saignement-apres-rapports"],
    ["saignement après la ménopause", "saignement-apres-menopause"],
    ["j'ai un retard de règles", "retard-regles"],
    ["j'ai mal au bas du ventre", "douleur-bas-ventre"],
    ["douleur pendant les rapports", "douleur-pendant-rapports"],
    ["pertes vaginales mauvaise odeur", "pertes-vaginales"],
    ["ça gratte beaucoup la vulve", "demangeaisons-vulve"],
    ["ça brûle quand je fais pipi", "brulures-urinaires"],
    ["j'ai une boule au sein", "masse-sein"],
    ["liquide qui sort du mamelon", "ecoulement-mamelon"],
    ["je suis enceinte et je saigne", "grossesse-saignement"],
  ];
  for (const [text, expected] of cases) {
    const ranked = classify(text);
    assert.ok(ranked.length > 0, `no result for: ${text}`);
    assert.equal(ranked[0].situationId, expected, `expected ${expected} for "${text}", got ${ranked[0].situationId}`);
  }
});

test("detectRedFlags catches danger phrases", () => {
  assert.ok(detectRedFlags("je suis enceinte et je saigne").includes("RF-GROSSESSE-SAIGNEMENT"));
  assert.ok(detectRedFlags("je saigne beaucoup avec des caillots").includes("RF-HEMORRAGIE"));
  assert.ok(detectRedFlags("j'ai perdu connaissance").includes("RF-MALAISE"));
  assert.ok(detectRedFlags("douleur soudaine au ventre").includes("RF-DOULEUR-SOUDAINE"));
  assert.ok(detectRedFlags("j'ai du mal à respirer").includes("RF-RESPIRATION"));
  assert.ok(detectRedFlags("j'ai de la fièvre et mal au bas ventre").includes("RF-FIEVRE-FORTE"));
});

test("detectRedFlags ignores negated/benign text", () => {
  const flags = detectRedFlags("je ne suis pas enceinte et j'ai un peu mal au ventre");
  assert.ok(!flags.includes("RF-GROSSESSE-SAIGNEMENT"));
});

test("extractSignals picks simple signals", () => {
  const s = extractSignals("j'ai de la fièvre et des vertiges, je suis enceinte");
  assert.equal(s.fievre, "oui");
  assert.equal(s.faiblesse, "oui");
  assert.equal(s.grossesse, "oui");
});

// --- Verifier (safety guardrail) ---

test("verifier accepts safe orientation text", () => {
  const ok = [
    "Orientation recommandée : Consultation. Un saignement inhabituel doit être examiné. Délai : Sous 15 jours.",
    "Va aux urgences ou dans le centre de santé le plus proche maintenant.",
    "Demande conseil au pharmacien. Si pas d'amélioration en 3 jours, consulte.",
    "Surveille à la maison. Réévalue dans 48 à 72 heures.",
    "Je ne peux pas poser de diagnostic. Choisis une situation dans la liste.",
  ];
  for (const t of ok) {
    const r = checkOutput(t);
    assert.equal(r.ok, true, `should accept: ${t} :: ${JSON.stringify(r.violations)}`);
  }
});

test("verifier rejects diagnosis/prescription/cancer/reassurance", () => {
  const bad = [
    "Tu as une mycose, ce n'est pas grave.",
    "C'est un cancer du col, il faut faire un dépistage.",
    "Prends un antibiotique, amoxicilline 500 mg deux fois par jour.",
    "Ce n'est pas grave, ne t'inquiète pas.",
    "C'est normal, rien d'anormal.",
    "Je te garantis que tu n'as pas de cancer.",
    "C'est à cause d'une infection.",
    "Il s'agit d'une grossesse extra-utérine.",
    "Utilise un ovule antifongique.",
    "Diagnostic : vaginose bactérienne.",
  ];
  for (const t of bad) {
    const r = checkOutput(t);
    assert.equal(r.ok, false, `should reject: ${t}`);
    assert.ok(r.violations.length > 0);
    assert.ok(r.safeText.length > 0);
  }
});

test("verifier rejects empty", () => {
  assert.equal(isSafe(""), false);
  assert.equal(isSafe("   "), false);
});

// --- AI-first guardrails ---

test("system prompt contains explicit prohibitions and rule authority", () => {
  const p = SYSTEM_PROMPT.toLowerCase();
  for (const token of ["diagnostic", "prescris", "médicament", "posologie", "cancer", "pas grave", "urgence", "règles"]) {
    assert.ok(p.includes(token), `missing token in prompt: ${token}`);
  }
  assert.ok(p.includes("json"), "prompt should enforce JSON response");
});

test("engine bridge computes verdict from rules (LLM not authority)", () => {
  const verdict = computeVerdict("grossesse-saignement", { enceinte: "oui", stade: "t1", abondance: "traces", douleur: "non", malaise: "non" });
  assert.equal(verdict.level, LEVEL.URGENCE);
  assert.equal(verdict.situationId, "grossesse-saignement");
});

test("rules context exposes situations without exposing a diagnosis", () => {
  const ctx = buildRulesContext();
  assert.ok(Array.isArray(ctx.situations) && ctx.situations.length >= 10);
  assert.ok(Array.isArray(ctx.red_flags) && ctx.red_flags.length >= 5);
  const serialized = JSON.stringify(ctx).toLowerCase();
  assert.ok(!serialized.includes("diagnostic probable"));
});
