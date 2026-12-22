// niche-test.mjs — true-crime/mysteries-only + nonfiction tests.
// Run: node worker/tools/niche-test.mjs
// Covers: exactly two niches, old stick-story niches NOT resolving,
// deterministic auto-rotation between the two, environment/role clamping
// with niche defaults, factCheckNote + hookText/hookLines preservation,
// US-only geos, and the nonfiction guardrails in the script prompt.
// (generate.mjs itself is not imported: it needs @netlify/blobs; its
// prompt embeds the same NONFICTION_GUARDRAILS / nicheCatalogueText
// asserted here from config.mjs.)
import assert from "node:assert/strict";
import fs from "node:fs";
import {
  NICHES, NICHE_IDS, AUTO_NICHE, NONFICTION_GUARDRAILS, CHANNEL,
  GEOS, TRENDING_NOW_GEOS, MAX_IDEAS, STORY_FILTER, DEFAULT_PLATFORMS,
  normalizeNiche, nicheById, rotateNiche, pickNiche, nicheCatalogueText, PILLARS,
} from "../../netlify/lib/config.mjs";
import { validateSpec, ENVIRONMENTS, ROLES, EMOTIONS, POSES, PROPS } from "../engine/spec.mjs";
import { buildScriptPrompt, parseSpec, resolveIdeaNiche, VOCAB } from "../engine/script.mjs";

let passed = 0;
const check = (name, fn) => { fn(); passed++; console.log("ok -", name); };

const EXPECTED = ["true-crime", "mysteries"];
const OLD_NICHES = ["history", "war", "science", "business", "sports", "geography",
  "biographies", "inventions", "disasters", "animals-nature", "space", "money",
  "internet", "ancient-civilizations", "exploration", "animals", "nature",
  "ancient", "biography", "finance", "tech", "technology", "sport", "disaster"];

check("exactly two niches: true-crime + mysteries, fully defined", () => {
  assert.deepEqual(NICHE_IDS, EXPECTED);
  assert.equal(CHANNEL.name, process.env.CHANNEL_NAME || "Chibi True Crime");
  for (const n of NICHES) {
    assert.ok(n.label && n.guidance.length > 40 && n.hookStyle.length > 20, n.id);
    assert.ok(n.environments.length >= 2 && n.environments.every((e) => ENVIRONMENTS.includes(e)), n.id);
    assert.ok(n.roles.length >= 2 && n.roles.every((r) => ROLES.includes(r)), n.id);
    assert.ok(n.thumbnailHooks.length >= 3, n.id);
    assert.ok(!n.thumbnailHooks[0].includes("{"), `${n.id} first thumbnail hook must be a usable default`);
    assert.ok(n.thumbnailHooks[0].split(/\s+/).length <= 4, n.id);
    assert.ok(n.hashtags.length >= 3 && n.seeds.length >= 3, n.id);
    assert.ok(n.seeds.every((s) => /america|american|united states|fbi|us\b/i.test(s)), `${n.id} seeds US-focused: ${n.seeds}`);
  }
  assert.deepEqual(PILLARS.map((p) => p.niche), EXPECTED);
  for (const id of EXPECTED) assert.ok(nicheCatalogueText().includes(id), id);
  for (const old of OLD_NICHES) assert.ok(!nicheCatalogueText().includes(`- ${old} (`), old);
});

check("contract vocabularies: environments/roles/emotions/poses/props", () => {
  assert.deepEqual(ENVIRONMENTS, ["police-station", "courtroom", "street", "house", "forest", "airport", "corkboard-office", "prison", "bank", "hospital", "school", "city", "riverbank", "plane"]);
  assert.deepEqual(ROLES, ["detective", "officer", "suspect", "witness", "family", "judge", "lawyer", "reporter", "survivor", "forensic", "dispatcher", "guard", "driver", "bystander", "attendant"]);
  for (const e of ["worried", "determined", "suspicious", "relieved"]) assert.ok(EMOTIONS.includes(e), e);
  for (const p of ["search", "hide"]) assert.ok(POSES.includes(p), p);
  assert.deepEqual(PROPS, ["magnifier", "flashlight", "phone", "notebook", "badge", "money-bag", "camera", "map", "key", "briefcase"]);
  // Prompt vocab mirrors spec vocab exactly.
  assert.deepEqual(VOCAB.environment, ENVIRONMENTS);
  assert.deepEqual(VOCAB.role, ROLES);
  assert.deepEqual(VOCAB.emotion, EMOTIONS);
  assert.deepEqual(VOCAB.pose, POSES);
  assert.deepEqual(VOCAB.prop, PROPS);
  const s = validateSpec({ niche: "true-crime", shots: [{ narration: "One clue.", environment: "corkboard-office", characters: [{ role: "forensic", emotion: "suspicious", pose: "search", prop: "magnifier" }] }] });
  assert.equal(s.shots[0].environment, "corkboard-office");
  assert.equal(s.shots[0].characters[0].role, "forensic");
  assert.equal(s.shots[0].characters[0].prop, "magnifier");
});

check("normalizeNiche: crime/mystery aliases resolve, old niches do NOT", () => {
  assert.equal(normalizeNiche("true-crime"), "true-crime");
  assert.equal(normalizeNiche("True Crime"), "true-crime");
  assert.equal(normalizeNiche("crime"), "true-crime");
  assert.equal(normalizeNiche("cold case"), "true-crime");
  assert.equal(normalizeNiche("mysteries"), "mysteries");
  assert.equal(normalizeNiche("Mystery"), "mysteries");
  assert.equal(normalizeNiche("unsolved"), "mysteries");
  assert.equal(normalizeNiche("AUTO"), AUTO_NICHE);
  for (const old of OLD_NICHES) assert.equal(normalizeNiche(old), null, old);
  assert.equal(normalizeNiche("cooking"), null);
  assert.equal(normalizeNiche(""), null);
  assert.equal(normalizeNiche(undefined), null);
  assert.equal(nicheById("True Crime").id, "true-crime");
  assert.equal(nicheById("war"), null);
});

check("auto-rotation alternates the two niches, deterministic, never repeats last", () => {
  assert.equal(rotateNiche({ seed: "2026-12-20::Some Case" }), rotateNiche({ seed: "2026-12-20::Some Case" }));
  for (const last of EXPECTED) {
    for (const seed of ["a", "b", "2026-12-20", "idea-42", "The Cold Case"]) {
      assert.notEqual(rotateNiche({ lastNiche: last, seed }), last, `${last}/${seed}`);
      assert.ok(EXPECTED.includes(rotateNiche({ lastNiche: last, seed })));
    }
  }
  const spread = new Set(Array.from({ length: 60 }, (_, i) => rotateNiche({ seed: `idea-${i}` })));
  assert.deepEqual([...spread].sort(), [...EXPECTED].sort()); // both niches in play, nothing else
});

check("pickNiche precedence: idea niche > pillar label > NICHE env > rotation", () => {
  assert.equal(pickNiche({ niche: "mysteries", pillar: "True Crime" }, { env: {} }), "mysteries");
  assert.equal(pickNiche({ pillar: "True Crime" }, { env: {} }), "true-crime");
  assert.equal(pickNiche({ niche: "history", title: "T" }, { env: {} }), rotateNiche({ seed: "T" })); // old niche ignored
  assert.equal(pickNiche({ niche: "auto", title: "T" }, { env: { NICHE: "war" } }), rotateNiche({ seed: "T" })); // invalid env ignored
  assert.equal(pickNiche({ title: "T" }, { env: { NICHE: "mystery" } }), "mysteries");
  const auto = pickNiche({ niche: "auto", id: "abc", lastNiche: "true-crime" }, { env: {} });
  assert.equal(auto, "mysteries");
  assert.equal(resolveIdeaNiche({ niche: "crime" }), "true-crime");
});

check("validateSpec clamps niche, resolves auto, preserves factCheckNote + hook", () => {
  const note = "Verify the 1971 date and ransom amount against FBI records.";
  const s = validateSpec({ title: "T", niche: "True Crime", factCheckNote: note, hookText: "He vanished mid-flight", shots: [{ narration: "One clue." }] });
  assert.equal(s.niche, "true-crime");
  assert.equal(s.factCheckNote, note);
  assert.ok(s.hookText && /VANISHED/.test(s.hookText), s.hookText);
  assert.ok(Array.isArray(s.hookLines) && s.hookLines.length >= 1 && s.hookLines.length <= 3, JSON.stringify(s.hookLines));
  assert.equal(validateSpec({ niche: "history", shots: [] }).niche, null);
  const a1 = validateSpec({ title: "Same Title", niche: "auto", lastNiche: "mysteries", shots: [] });
  const a2 = validateSpec({ title: "Same Title", niche: "auto", lastNiche: "mysteries", shots: [] });
  assert.equal(a1.niche, "true-crime");
  assert.equal(a1.niche, a2.niche);
  // Hook defaults exist even when the script omits hookText.
  const bare = validateSpec({ title: "The Empty Room", shots: [{ narration: "Nobody saw her leave that night." }] });
  assert.ok(bare.hookText.length > 0 && bare.hookLines.length >= 1);
  assert.ok(validateSpec({ factCheckNote: "x".repeat(900), shots: [] }).factCheckNote.length <= 600);
});

check("niche defaults fill invalid environment/role; legacy defaults without niche", () => {
  const crime = validateSpec({ niche: "true-crime", shots: [{ narration: "x", environment: "moon", characters: [{ role: "wizard" }] }] });
  assert.equal(crime.shots[0].environment, "police-station");
  assert.equal(crime.shots[0].characters[0].role, "detective");
  const mystery = validateSpec({ niche: "mysteries", shots: [{ narration: "x", characters: [{}] }] });
  assert.ok(ENVIRONMENTS.includes(mystery.shots[0].environment));
  assert.ok(ROLES.includes(mystery.shots[0].characters[0].role));
  const off = validateSpec({ niche: "mysteries", shots: [{ narration: "x", environment: "bank", characters: [{ role: "guard" }] }] });
  assert.equal(off.shots[0].environment, "bank");
  assert.equal(off.shots[0].characters[0].role, "guard");
  const legacy = validateSpec({ shots: [{ narration: "x", environment: "moon", characters: [{ role: "wizard" }] }] });
  assert.ok(ENVIRONMENTS.includes(legacy.shots[0].environment));
  assert.ok(ROLES.includes(legacy.shots[0].characters[0].role));
  for (const n of NICHES) {
    const s = validateSpec({ niche: n.id, shots: [{ narration: "x", characters: [{}] }] });
    assert.ok(s.hashtags.length >= 3, `${n.id} hashtags default from niche`);
    assert.ok(s.thumbnail.text.split(/\s+/).length <= 4, n.id);
  }
});

check("US-only geos, story filter, platforms default (FB opt-in)", () => {
  assert.deepEqual(GEOS, ["US"]);
  assert.deepEqual(TRENDING_NOW_GEOS, ["US"]);
  assert.equal(MAX_IDEAS, 24);
  assert.deepEqual(DEFAULT_PLATFORMS, ["youtube", "facebook", "instagram"]); // Facebook opt-in via env/toggle
  for (const t of ["Cold case solved by DNA evidence", "Man arrested after bank heist", "Woman vanished without a trace", "Unsolved mystery: last seen at airport"])
    assert.ok(STORY_FILTER.test(t), t);
  for (const t of ["Local team wins championship final", "New smartphone launch announced", "Ancient tomb discovered by archaeologists", "Stock market rally continues"])
    assert.ok(!STORY_FILTER.test(t), t);
});

check("script prompt: guardrails + niche + hook-first + NO subtitles", () => {
  for (const phrase of ["documented", "Never invent quotes", "defamatory claims about living people",
    "presumption of innocence", "fictionalised chibi", "never a real person's likeness",
    "No graphic gore", "victim-respectful", "factCheckNote", "hook lands in the first line",
    "NO burned-in subtitles", "allegations as allegations"]) {
    assert.ok(NONFICTION_GUARDRAILS.includes(phrase), phrase);
  }
  const p = buildScriptPrompt({ title: "The Cold Case", hook: "One clue.", niche: "true-crime" }, "short");
  assert.ok(p.includes(NONFICTION_GUARDRAILS));
  assert.match(p, /Niche: true-crime \(True Crime\)/);
  assert.match(p, /victim-respectfully/);
  assert.match(p, /ONE CLUE CRACKED IT/);
  assert.match(p, /"niche": "true-crime"/);
  assert.match(p, /"factCheckNote": REQUIRED/);
  assert.match(p, /"hookText":/);
  assert.match(p, /"hookLines":/);
  assert.match(p, /"contentWarning":/);
  assert.match(p, /shot 1 is a dramatic visual/);
  assert.match(p, /NO burned-in subtitles or captions/);
  assert.doesNotMatch(p, /stick/i);
  assert.match(p, /police-station, courtroom, street, house, forest, airport, corkboard-office/);
  assert.match(p, /detective, officer, suspect, witness, family, judge, lawyer, reporter, survivor, forensic, dispatcher, guard, driver, bystander, attendant/);
  const d = buildScriptPrompt({ title: "The Vanishing", niche: "mysteries" }, "long");
  assert.match(d, /Niche: mysteries/);
  assert.match(d, /hook -> setup -> escalation -> twist -> punchline/);
  const auto1 = buildScriptPrompt({ title: "Some Case", niche: "auto" }, "short");
  const auto2 = buildScriptPrompt({ title: "Some Case", niche: "auto" }, "short");
  assert.equal(auto1, auto2);
  assert.match(auto1, /"niche": "(true-crime|mysteries)"/);
});

check("parseSpec preserves niche + factCheckNote + hookText/hookLines", () => {
  const raw = {
    title: "T", niche: "mysteries", factCheckNote: "Verify last sighting against police report.",
    hookText: "She vanished at noon", hookLines: ["She vanished", "at noon"],
    contentWarning: "Content note: missing-person case.",
    shots: [{ narration: "No trace remained.", environment: "forest", characters: [{ role: "detective", pose: "search", prop: "flashlight" }] }],
    caption: "c", hashtags: ["mystery"], thumbnail: { text: "STILL NO EXPLANATION", emotion: "worried", accent: "red" },
  };
  const s = parseSpec(raw, "short", validateSpec);
  assert.equal(s.niche, "mysteries");
  assert.match(s.factCheckNote, /police report/);
  assert.ok(s.hookText.length > 0 && s.hookLines.length >= 1);
  assert.match(s.contentWarning, /missing-person/);
  assert.equal(s.shots[0].characters[0].role, "detective");
});

check("no caption rendering reference in the composition (grep)", () => {
  const root = new URL("../remotion/Root.jsx", import.meta.url);
  const src = fs.readFileSync(root, "utf8");
  assert.doesNotMatch(src, /Captions/);
  // Main composition file(s): no word-by-word caption component import.
  const dir = new URL("../remotion/", import.meta.url);
  // Every component Root.jsx imports (the compositions) must be
  // caption-free: no Captions import, no word-by-word caption rendering.
  const imports = [...src.matchAll(/from\s+["']\.\/([^"']+)["']/g)].map((m) => m[1]);
  assert.ok(imports.length >= 1, "Root imports compositions");
  for (const name of imports) {
    const text = fs.readFileSync(new URL(name, dir), "utf8");
    assert.doesNotMatch(text, /Captions/, name);
  }
  // And the worker must explicitly disable captions in render props.
  const run = fs.readFileSync(new URL("../run.mjs", import.meta.url), "utf8");
  assert.match(run, /captions: false/);
  assert.doesNotMatch(run, /process\.env\.CAPTIONS/);
});

console.log(`\n${passed} niche checks passed.`);
