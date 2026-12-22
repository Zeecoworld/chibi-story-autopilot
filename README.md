# Chibi True Crime Engine

Automated cute chibi-animation **true crime + mysteries** videos for a
**US audience**: realtime US trend ideas → Gemini picks documented cases →
spark auto-select queue production → GitHub Actions renders with Remotion
(single Gemini narrator, big hook title first, **no burned-in subtitles**)
→ Cloudinary → auto-post to YouTube Shorts/long, TikTok and Facebook Reel
(Shorts only) → **video file AND Queue card auto-delete once every
selected platform confirms with its post ID** (slim posted-history kept).

Separate brand, separate accounts: this project must not reuse
stick-story-engine or Zeecomedia YouTube/TikTok/Facebook accounts, apps or
tokens. See `DEPLOY-CHECKLIST.md` and `.env.example`.

## Sample (approved look)

- `sample-chibi-true-crime-v2.mp4` — approved 51s sample Short (D.B.
  Cooper): no subtitles, big spoken hook title in the first 3 seconds,
  gentle chibi motion. `sample-chibi-true-crime.mp4` is v1 (with
  subtitles, superseded). Contact sheets:
  `sample-contact-sheet-v2.png` / `sample-contact-sheet.png`.
- Built by `build_sample_v2.py` / `build_sample.py` (PIL/ffmpeg stand-in
  renderer, stand-in voice); `script.md` is the sample script. These
  sample files are reference only — production rendering is Remotion.

## Niches + nonfiction guardrails

Exactly **two niches** (`netlify/lib/config.mjs`): `true-crime` and
`mysteries`. Aliases `crime`/`cold-case` → true-crime and
`mystery`/`unsolved` → mysteries resolve; **every old stick-story niche
name (history, war, science, sports, space, …) deliberately returns
null**, so legacy data can never pull the channel off-topic. `auto`
rotates between the two, never repeating the last niche back-to-back.

Guardrails (`NONFICTION_GUARDRAILS`, embedded in idea + script prompts):
documented cases only; never invent quotes/dates/numbers/names;
allegations stay allegations, presumption of innocence; fictionalised
chibi characters, never a real likeness; no gore or injury detail,
victim-respectful, never glorify the offender; mysteries separate fact
from unknown (theories as theories, no conspiracy/paranormal as fact);
hook in the first line; sensitive cases carry a `contentWarning`; every
idea/script carries a `factCheckNote` (claims + source kinds to verify).

## Realtime USA trends (Ideas tab)

US-only sources (`netlify/lib/realtime.mjs`, `GEOS = ["US"]` — explicitly
no UK/Canada): Google Trends US, Google News US plus US true-crime and
unsolved-mystery topic searches, NPR, ABC News, Reddit
r/UnresolvedMysteries + r/TrueCrime (topic feeds, country ALL), YouTube
autocomplete `hl=en-US&gl=US`, and Google Trends related searches on
US-focused niche seeds (SerpApi if `SERPAPI_KEY` set, else free direct).
Candidates are classified/filtered to true crime + mysteries only;
celebrity gossip, politics/opinion, live/score/weather/market churn and
graphic content are rejected before Gemini sees them. Gemini curates up
to 24 ideas (title, scroll-stopping `hook`, thumbnail text, niche,
why-now, hashtags, `contentWarning`, `factCheckNote`); without a Gemini
key a deterministic ranking fallback fills the tab, honestly labelled.

Refresh: scheduled function every **3 hours**, Ideas tab auto-refreshes
when data is older than 3h, manual "Refresh trends now" + topic search.
Every idea is spark-scored and has one-click **Queue Short / Queue Long**
(plus multi-pick with format/niche/platform/schedule controls). Duplicate
guard refuses re-queueing a story already in the Queue or posted history.

### ⚡ Automatic selection (spark → production, at least 2/day)

After each refresh, highest-spark ideas auto-queue under hard caps
(`netlify/lib/autoselect.mjs`). **Exact defaults:**

| Setting | Default |
|---|---|
| `AUTO_SELECT` | on |
| `AUTO_SELECT_MIN_SPARK` | **75** (free auto-queue threshold) |
| `AUTO_SELECT_MIN_PER_DAY` | **2** (daily minimum, see fill below) |
| `AUTO_SELECT_MAX_PER_DAY` | **3** |
| `AUTO_SELECT_SLOTS` | **09:00, 14:00, 19:00** |
| `AUTO_SELECT_TZ` | **Africa/Lagos** |
| `AUTO_SELECT_MIN_GAP_HOURS` | 4 |
| `AUTO_SELECT_LEAD_MINUTES` | 45 |
| `AUTO_SELECT_LONG_EVERY` | 5 (every 5th auto-pick is a Long; 0 = never) |
| `AUTO_SELECT_TOP_NICHES` | 3 (only 2 niches exist; hottest niche first) |
| `AUTO_SELECT_REVIEW` | off (on = drafts needing one-click approval) |
| Platforms | `youtube,tiktok` (Facebook opt-in, see below) |

**Daily-minimum fill (at least 2 videos/day):** if fewer than
`AUTO_SELECT_MIN_PER_DAY` (2) picks today clear spark ≥ 75, the
best-available eligible ideas fill up to the minimum — still
true-crime/mysteries only, spark ≥ 40 floor, fully deduped against
Queue + posted history + auto-select log, never a repeat story. Fill
picks are labelled `daily-minimum fill` in their reason. Picks beyond
the minimum still need spark ≥ 75, and the 3/day cap always wins. So
whenever at least 2 eligible ideas exist, the channel queues ≥ 2/day
(max 3), scheduled into the 09:00/14:00/19:00 Africa/Lagos slots.

Spark (0–100): trend strength 35, candidate score 25, sources 15,
country presence 10, recency 10, velocity 3, niche placeholder 2.
Selection is niche-trend-first (true crime vs mysteries, hottest first),
then spark, with repeat penalties. Never re-queues the same story.

## Formats

- **Short** (default): 45–75s vertical 9:16, 14–20 shots. Shot 1 is the
  hook: dramatic visual + spoken hook line + big on-screen hook title
  (`hookText`/`hookLines`) for the first ~3 seconds. **No burned-in
  subtitles, ever.** Reel/Shorts cover rendered (720×1280).
- **Long**: 2–3 min 16:9, 48–64 shots, exactly 5 acts
  (hook → setup → escalation → twist → punchline), custom thumbnail.
  Long videos skip Facebook (Reels API is 3–90s vertical).

Per-idea length wins, then `FORMAT`, then `CHIBI_FORMAT`, then Short.

### Production pack (every video)

Per-platform descriptions with AI disclosure ("narration and chibi
animation are AI-generated; fictionalised chibi characters"), content
warning prepended, hashtags; pinned-comment text (manual pin — no
platform API here can pin reliably); Reel cover + cover timestamp;
duplicate fingerprint; Queue failure alerts; and an SRT/VTT subtitle
**file** for optional manual upload (accessibility) — it is never burned
into the video.

## Architecture

```
Netlify (public/ Ideas+Queue UI, netlify/functions, netlify/lib)
  ideas/queue/post-due (15 min)/post-video-background/refresh (3h)
  Blobs stores: chibi-ideas, chibi-queue, chibi-production, chibi-auth
        │  repository_dispatch (render-videos)
        ▼
GitHub Actions (.github/workflows/render.yml) → worker/run.mjs
  Gemini shot-spec script (worker/engine/script.mjs, validateSpec)
  → Gemini TTS narrator per shot (silent fallback labelled, never hidden)
  → Remotion render (worker/remotion/**) → Cloudinary
     (chibi-stories/ videos, chibi-thumbnails/ thumbs+covers)
        │  ready report (queue-status)
        ▼
Netlify posts at the scheduled time → auto-delete file + Queue card
only after EVERY selected platform confirms with a post ID.
```

Shot-spec contract: `validateSpec(raw, format)` returns title, format,
niche, `factCheckNote`, `hookText`, `hookLines`, shots, caption,
hashtags, thumbnail. Vocabularies: environments `police-station,
courtroom, street, house, forest, airport, corkboard-office, prison,
bank, hospital, school, city, riverbank, plane`; roles `detective,
officer, suspect, witness, family, judge, lawyer, reporter, survivor,
forensic, dispatcher, guard, driver, bystander, attendant`; emotions
the original 8 + `worried, determined, suspicious, relieved`; poses the
original 10 + `search, hide`; props `magnifier, flashlight, phone,
notebook, badge, money-bag, camera, map, key, briefcase`. Composition
IDs in `worker/run.mjs` must match `worker/remotion/Root.jsx`.

Production data (script, voice) is saved before rendering, locally and
on Netlify, so a failed job resumes at the failed stage.

## Posting behaviour

- **YouTube** Shorts + long via OAuth (`youtube.upload`); connect from
  the Queue tab. Custom thumbnail (long) / cover (Short) best-effort.
- **TikTok**: Direct Post API. **Private-only (`SELF_ONLY`) / inbox
  until this app passes TikTok audit** — public posting needs audit
  approval for this brand's own TikTok app. AI-generated flag on.
- **Facebook Page Reel** (Shorts only): **opt-in**. Defaults are
  `youtube,tiktok` so an unconfigured Facebook never blocks auto-delete.
  Opt in per batch in the Ideas tab, or set
  `DEFAULT_PLATFORMS=youtube,tiktok,facebook` /
  `AUTO_SELECT_PLATFORMS=youtube,tiktok,facebook` after configuring
  `FB_PAGE_ID` + long-lived `FB_PAGE_ACCESS_TOKEN`. Standard Access
  publishes to your own Page; other Pages need App Review + Business
  Verification.
- A platform failure never breaks the others; it is recorded per
  platform with Queue alerts and Retry buttons, and the MP4 is kept.
- **Card auto-delete (hard rule):** the Cloudinary file AND the Queue
  card are deleted only when every selected platform confirmed posted
  with a platform post ID. Any failure/pending/manual fallback keeps
  both. A slim posted-history entry (title, niche, platform IDs/URLs)
  is written first and kept for audit/dedupe. Toggles:
  `AUTO_DELETE_AFTER_POST` (on), `AUTO_DELETE_QUEUE_ITEM` (on),
  `AUTO_DELETE_THUMBNAIL` (off), `AUTO_DELETE_MAX_ATTEMPTS` (5).

## Voice

Single Gemini narrator (`TTS_VOICE`, default Charon), one TTS call per
shot for exact timing. Failed shots get labelled silent fallback
(`silentShots` + Queue alert) instead of failing the video;
`TTS_STRICT=1` fails the render instead.

## Environment variables

Full annotated list in **`.env.example`** (grouped Netlify vs GitHub,
with defaults). Headlines: `ADMIN_PASSWORD`, `WORKER_SECRET`,
`GEMINI_API_KEY`, GitHub App (`GITHUB_APP_ID` + `GITHUB_APP_PRIVATE_KEY_BASE64`, auto-renewing; `GITHUB_TOKEN` is only a fallback) + `GITHUB_REPO`, Cloudinary trio,
`YT_CLIENT_ID/SECRET`, TikTok quartet, `FB_PAGE_ID` +
`FB_PAGE_ACCESS_TOKEN`, spark/auto-delete/platform vars above.
`[YOUR-EMAIL]` placeholders in `public/privacy.html` (×2),
`public/terms.html` (×1) and `public/contact.html` (×1) — **4 spots** —
must be replaced with a real monitored address before app submissions.

## Limits (honest)

- Trend sources are free/no-key and can rate-limit or 403 datacenter
  IPs; failures are recorded per source and the last good refresh is
  served labelled stale. Google News topic-search RSS is best-effort.
- Gemini can still get facts wrong: the `factCheckNote` + content
  warning are there for human review; use `AUTO_SELECT_REVIEW=on` if
  you want approval before rendering.
- TikTok public posting and Facebook Advanced Access depend on platform
  review; until then TikTok is private/inbox and Facebook is own-Page.
- Pinned comments are text only (post + pin manually).
- Tests passing is not a live post: first real render/post must be
  verified end-to-end (see checklist).

## Tests

```
npm test
```

Runs `worker/tools/*-test.mjs`: spec (vocab/hook/timings/audio),
pipeline (prompt/parse/retry, TikTok payloads, TTS fallback, layout),
niche (two niches only, old niches rejected, US geos, no-caption grep),
autodelete (all-confirm deletes file+card, one failure keeps both,
history retained), realtime (US-only feeds/classify/rejects/dedupe),
autoselect (spark, caps, dedupe, slots, **daily-minimum fill ≥2/day**),
facebook (payloads/caption/cover/opt-in), production (descriptions,
warnings, hook frame, duplicate guard, alerts). No network, no keys.
