// ===== Channel profile. Gemini uses this to pick ideas and write chibi
// true-crime / mystery scripts. Edit name/positioning to match the real
// channel before deploying (CHANNEL_NAME overrides the name).
// The channel covers TRUE CRIME and MYSTERIES ONLY, for a US audience:
// true, documented, nonfiction cases and unsolved mysteries, acted out by
// cute fictionalised chibi characters. No other niches, ever.
// NOTE: this module is also bundled into the Remotion composition (via
// worker/engine/spec.mjs), where `process` may not exist — always guard it.
const ENV = typeof process !== "undefined" && process.env ? process.env : {};
export const CHANNEL = {
  name: ENV.CHANNEL_NAME || "Chibi True Crime",
  positioning: "a cute chibi-animation channel telling gripping TRUE CRIME and MYSTERY stories only — documented American cases, cold cases, heists, trials, disappearances and unsolved mysteries — for a US audience, acted out by fictionalised chibi characters. Never any other niche, never a coding, how-to or lecture channel, and never fiction presented as fact",
  audience: "US true-crime and mystery fans on YouTube Shorts, YouTube long-form, TikTok and Facebook Reels who love a documented case told fast and visually; they want the clue, the twist and what is still unknown, not tutorials or gore",
  style: "one narrator telling a case over cute chibi scenes: a scroll-stopping hook in the very first line (spoken, with a big on-screen hook title for the first ~3 seconds; NO burned-in subtitles), rising tension, a turning point, a satisfying or honestly-open ending. Vivid, human, plain spoken language, one idea per shot",
  avoid: ["any niche other than true crime and mysteries", "tutorials, how-tos, tips or listicles", "coding, programming or developer topics", "tool reviews, comparisons or product news recaps", "hype and speculation presented as fact", "politics and celebrity gossip", "stories that cannot be told from well-documented facts", "invented quotes, dialogue or events", "defamatory claims about living people", "graphic gore, injury detail or real-person likenesses", "glorifying offenders or mocking victims"],
};

// Shared nonfiction guardrails, embedded verbatim in the idea-generation
// prompt (generate.mjs) and the script prompt (worker/engine/script.mjs).
export const NONFICTION_GUARDRAILS = `NONFICTION RULES (non-negotiable):
- True crime and mysteries only: every story must be a real, documented, nonfictional case or unsolved mystery (US cases preferred), told from well-documented facts. If a story cannot be told honestly from documented facts, drop it.
- Never invent quotes, dialogue, dates, numbers, names or events. Soften anything uncertain ("around", "reportedly", "records suggest") and leave out details you are unsure of.
- No defamatory claims about living people: only state what is documented (charges, convictions, court findings, reputable reporting), present allegations as allegations, and respect the presumption of innocence.
- Characters are fictionalised chibi figures acting the story out, never a real person's likeness, voice or signature look.
- No graphic gore and no injury detail. Stay tasteful and victim-respectful: respect victims, survivors and families, focus on the clue, the evidence, the investigation, the court outcome and the lessons, and never linger on suffering or glorify the offender.
- Mysteries: separate documented fact from what is genuinely unknown; present theories as theories, and never present speculation, conspiracy theories or the paranormal as fact.
- The hook lands in the first line: open in the middle of the most dramatic documented moment or pose the question the story answers. That first line is spoken and shown as a big on-screen hook title; there are NO burned-in subtitles.
- Sensitive cases carry a short, respectful content warning (see the contentWarning field) instead of graphic detail.
- Always include a "factCheckNote": the key claims (dates, numbers, names, outcomes) and the kind of sources (court records, official reports, reputable news, reference works) a human should verify before publishing.`;

// Video formats. "short" = vertical Short/TikTok/Reel; "long" = 16:9, 5 acts, custom thumbnail.
export const FORMATS = {
  short: { id: "short", label: "Short (45-75s, vertical)", minShots: 14, maxShots: 20, minSec: 45, maxSec: 75, aspect: "9:16", thumbnail: false },
  long: { id: "long", label: "Long (2-3 min, 16:9 + thumbnail)", minShots: 48, maxShots: 64, minSec: 120, maxSec: 180, aspect: "16:9", thumbnail: true, acts: ["hook", "setup", "escalation", "twist", "punchline"] },
};
export const ACTS = FORMATS.long.acts;

// Per-idea length wins, then FORMAT, then CHIBI_FORMAT, then short.
export function pickFormat(idea = {}, env = ENV) {
  for (const v of [idea.length, idea.format, env.FORMAT, env.CHIBI_FORMAT]) {
    const s = String(v || "").toLowerCase();
    if (s === "short" || s === "long") return s;
  }
  return "short";
}

// ===== Niches: exactly two — true crime and mysteries. One definition per
// niche drives idea seeds, script guidance, staging defaults
// (environments/roles), thumbnail hooks and hashtags. =====
// environments/roles must stay inside the vocabularies in
// worker/engine/spec.mjs (contract: police-station, courtroom, street,
// house, forest, airport, corkboard-office, prison, bank, hospital,
// school, city, riverbank, plane; detective, officer, suspect, witness,
// family, judge, lawyer, reporter, survivor, forensic, dispatcher,
// guard, driver, bystander, attendant).
// thumbnailHooks: patterns to adapt, max 4 words once {placeholders} are
// filled; the first pattern is placeholder-free so it can be used as a
// safe default.
export const NICHES = [
  { id: "true-crime", label: "True Crime",
    guidance: "Documented cases only (US cases preferred), told tastefully and victim-respectfully: the crime in outline, the clue, the evidence, the investigation and the court outcome. No graphic detail, no gore, no glorifying the offender, and no claims about living people beyond documented charges, convictions and court findings; allegations stay allegations.",
    hookStyle: "Open on the documented clue or moment that cracked the case (or the mistake that gave them away), then go back to the beginning.",
    environments: ["police-station", "courtroom", "corkboard-office", "street", "house", "prison", "bank", "city"],
    roles: ["detective", "officer", "suspect", "witness", "family", "judge", "lawyer", "reporter", "forensic", "dispatcher"],
    thumbnailHooks: ["ONE CLUE CRACKED IT", "THE {OBJECT} GAVE HIM AWAY", "CAUGHT AFTER {YEARS} YEARS"],
    hashtags: ["truecrime", "coldcase", "truecrimestories", "crimestory"],
    seeds: ["famous American cold case solved", "FBI manhunt captured true story", "American bank heist true story", "cold case DNA solved America", "US trial that shocked the country"] },
  { id: "mysteries", label: "Mysteries",
    guidance: "Documented unsolved cases and disappearances (US cases preferred). Separate established fact from what is genuinely unknown, present theories as theories, respect the missing and their families, and never present speculation, conspiracy or the paranormal as fact.",
    hookStyle: "Open on the last documented sighting or the evidence that still makes no sense, then walk the timeline.",
    environments: ["house", "forest", "corkboard-office", "street", "airport", "city", "riverbank", "plane"],
    roles: ["detective", "officer", "witness", "family", "reporter", "survivor", "forensic", "dispatcher", "bystander", "attendant"],
    thumbnailHooks: ["STILL NO EXPLANATION", "{NAME} VANISHED WITHOUT TRACE", "THE EVIDENCE MAKES NO SENSE"],
    hashtags: ["mystery", "unsolved", "unsolvedmystery", "missingperson"],
    seeds: ["unsolved disappearance mystery America", "famous unsolved mystery United States", "missing person case still unsolved America", "strangest unsolved case FBI files", "vanished without a trace America"] },
];
export const NICHE_IDS = NICHES.map((n) => n.id);
export const AUTO_NICHE = "auto";
const NICHE_BY_ID = new Map(NICHES.map((n) => [n.id, n]));
const slugify = (v) => String(v ?? "").toLowerCase().replace(/&/g, " and ").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
// Aliases: ONLY crime/mystery-adjacent names resolve. Every other old
// stick-story niche name (history, war, science, sports, space, money,
// internet, disasters, ...) deliberately returns null from normalizeNiche,
// so legacy data can never pull this channel off true crime / mysteries.
const NICHE_ALIASES = {
  auto: AUTO_NICHE, rotate: AUTO_NICHE, any: AUTO_NICHE,
  crime: "true-crime", truecrime: "true-crime", "true-crime-story": "true-crime",
  "cold-case": "true-crime", heist: "true-crime", trial: "true-crime",
  mystery: "mysteries", unsolved: "mysteries", disappearance: "mysteries",
  "missing-person": "mysteries", "unsolved-mystery": "mysteries",
};
for (const n of NICHES) NICHE_ALIASES[slugify(n.label)] = n.id;

/** Clamp any niche-ish value (id, label or alias) to a niche id, "auto", or null. */
export function normalizeNiche(v) {
  const s = slugify(v);
  if (!s) return null;
  if (NICHE_BY_ID.has(s)) return s;
  return NICHE_ALIASES[s] || null;
}
export const nicheById = (id) => NICHE_BY_ID.get(normalizeNiche(id)) || null;

// FNV-1a, same family as spec.mjs sceneSeed: stable across runs and machines.
export function nicheSeedHash(seed) {
  const s = String(seed ?? "");
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193); }
  return h >>> 0;
}

/**
 * Deterministic auto-rotation between the two niches: same seed -> same
 * niche, and never the last niche used (when known), so back-to-back
 * videos alternate true crime / mysteries.
 */
export function rotateNiche({ lastNiche = null, seed = "" } = {}) {
  let i = nicheSeedHash(seed) % NICHE_IDS.length;
  if (NICHE_IDS[i] === normalizeNiche(lastNiche)) i = (i + 1) % NICHE_IDS.length;
  return NICHE_IDS[i];
}

/**
 * Resolve the concrete niche for an idea. Precedence: explicit idea niche
 * (idea.niche, then the legacy idea.pillar label), then a specific NICHE env
 * setting, then deterministic auto-rotation seeded by idea id/title/date and
 * avoiding lastNiche. Always returns a real niche id, never "auto".
 */
export function pickNiche(idea = {}, { env = ENV, lastNiche = null, seed = null, date = null } = {}) {
  for (const v of [idea?.niche, idea?.pillar]) {
    const n = normalizeNiche(v);
    if (n && n !== AUTO_NICHE) return n;
  }
  const fromEnv = normalizeNiche(env?.NICHE);
  if (fromEnv && fromEnv !== AUTO_NICHE) return fromEnv;
  const s = seed ?? idea?.id ?? idea?.title ?? date ?? new Date().toISOString().slice(0, 10);
  return rotateNiche({ lastNiche: lastNiche ?? idea?.lastNiche ?? null, seed: s });
}

/** Compact niche catalogue for prompts: id, label and one-line guidance. */
export const nicheCatalogueText = () =>
  NICHES.map((n) => `- ${n.id} (${n.label}): ${n.guidance}`).join("\n");

/** Full prompt block for one resolved niche (script + thumbnail guidance). */
export function nichePromptBlock(id) {
  const n = nicheById(id);
  if (!n) return "";
  return `Niche: ${n.id} (${n.label}). ${n.guidance}
Hook style: ${n.hookStyle}
Preferred environments: ${n.environments.join(", ")}. Preferred roles: ${n.roles.join(", ")}.
Title/thumbnail hook patterns for this niche (adapt, max 4 words on the thumbnail): ${n.thumbnailHooks.join(" | ")}.
Hashtags to draw from: ${n.hashtags.map((h) => "#" + h).join(" ")}.`;
}

// Each niche is a pillar with seed searches. Rising searches are pulled for
// a rotating seed per niche (see generate.mjs), not every seed every time.
export const PILLARS = NICHES.map((n) => ({ name: n.label, niche: n.id, seeds: n.seeds }));

export const MODIFIERS = ["", " story", " documentary", " true story"];
// US audience only. The code paths stay generic (they iterate these lists),
// but this channel deliberately trends/searches in the US alone.
export const GEOS = ["US"];
export const TREND_TIME = "today 1-m";
export const TREND_PROPERTY = "youtube";
export const TRENDING_NOW_GEOS = ["US"];
// Realtime refresh cadence: scheduled function kicks a refresh every 3h;
// the Ideas tab auto-refreshes when data is older than this.
export const TREND_REFRESH_HOURS = 3;
// Trending-now titles must look like a true-crime or mystery story, not
// general news, sport, tech, history or entertainment.
export const STORY_FILTER = /\b(true crime|cold case|murder|homicide|killer|suspect|arrested|charged|convicted|sentenced|trial|courtroom|jury|verdict|guilty|innocent|police|detective|investigation|investigators|evidence|forensic|dna evidence|fbi|manhunt|fugitive|confession|alibi|witness|victim|missing|disappeared|disappearance|vanished|unsolved|mystery|heist|robbery|kidnapped|kidnapping|hostage|ransom|prison escape|escaped prison|scam|ponzi|fraud|autopsy|coroner|sheriff|deputy|search warrant|person of interest|last seen|without a trace)\b/i;
export const TECH_FILTER = STORY_FILTER; // legacy alias name; now the true-crime/mystery filter
export const MAX_IDEAS = 24; // US-only refresh, split across the two niches

// Single narrator voice (Gemini TTS voice name). Override with TTS_VOICE.
export const NARRATOR = { voice: "Charon", style: "in a warm, confident true-crime storyteller voice, clear and expressive, with natural pauses for suspense and respect for the people in the case" };

// Platforms a video can post to. Per-idea selection wins (Ideas-tab
// toggles), then DEFAULT_PLATFORMS / AUTO_SELECT_PLATFORMS env (comma list,
// e.g. "youtube,tiktok,facebook" — this is how spark auto-select opts into
// Facebook), else YouTube+TikTok. Facebook is OPT-IN by default (kept from
// stick-story-engine, safer for auto-delete): set
// DEFAULT_PLATFORMS=youtube,tiktok,facebook (or AUTO_SELECT_PLATFORMS for
// auto-picks, or tick Facebook per idea in the Ideas tab) once
// FB_PAGE_ID/FB_PAGE_ACCESS_TOKEN are configured, so an unconfigured
// Facebook never blocks auto-delete. Long format drops Facebook: API Reels
// are 3-90s vertical, long videos are 2-3 min 16:9.
export const PLATFORMS = ["youtube", "tiktok", "facebook", "instagram"];
export const DEFAULT_PLATFORMS = ["youtube", "facebook", "instagram"];
const cleanPlatforms = (v) => [...new Set((Array.isArray(v) ? v : String(v || "").split(",")).map((p) => String(p).trim().toLowerCase()).filter((p) => PLATFORMS.includes(p)))];
export function pickPlatforms(idea = {}, env = ENV) {
  let list = cleanPlatforms(idea.platforms);
  if (!list.length) list = cleanPlatforms(env?.DEFAULT_PLATFORMS || env?.AUTO_SELECT_PLATFORMS);
  if (!list.length) list = [...DEFAULT_PLATFORMS];
  if (pickFormat(idea, env) === "long") list = list.filter((p) => p !== "facebook");
  return list.length ? list : ["youtube"];
}
