# Tasks: Ghost Tour

Budget: about 18 build hours over 4 sessions. Each task has a timebox; past it, cut scope or change approach (playbook: execution checklist).
After each task: run tests, tick the box, add one line to `KIRO_USAGE.md`.
⚠ = ask the user before doing it (install, deploy, stack change).

## Day 1 (Dec 1) — skeleton, deploy, data in (≈4.5 h)

- [x] 1. Scaffold the app ⚠ (installs Next.js, Tailwind, Vitest, fast-check, tsx) — 45 min
  - create-next-app (TypeScript, App Router, Tailwind, `src/`), add Vitest + fast-check + tsx.
  - npm scripts: `test`, `test:rules`, `golden`, `check:submission`.
  - MIT `LICENSE`, README stub, `KIRO_USAGE.md`, `.env.example`.
  - `scripts/check-submission.sh` passes; `.gitignore` has no `.kiro` entry.
  - One smoke test passes.
  - _Requirements: 8.1, 8.2, 8.3_

- [x] 2. Deploy hello-world to Vercel ⚠ — 15 min
  - Moved up from Day 3 per playbook ("deploy in hour one, keep main demoable").
  - _Requirements: 8.6_

- [x] 3. Address search slice: GeoSearch → candidates → confirm — 60 min
  - `lib/data/geosearch.ts` (`resolveAddress`, de-dupe by BIN, drop missing BBL/BIN).
  - `/api/resolve` route; `page.tsx` search box + candidate list; selecting goes to `/tour?bbl&bin&label` (placeholder page).
  - Unit tests on a saved GeoSearch response.
  - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.6_

- [x] 4. Socrata client + HPD violations fetcher — 60 min
  - `lib/data/socrata.ts` (timeout, app token, SoQL escaping, BBL/BIN digit validation, `datasetUpdatedAt`).
  - `lib/data/hpd-violations.ts` (`normalizeHpd`, `fetchHpd`) with source URLs.
  - Unit tests on saved rows, including a row with no ID.
  - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.6, 2.7_

- [x] 5. 311 fetcher — 45 min
  - `lib/data/nyc311.ts` (`normalize311`, `fetch311`), agency HPD/DOHMH, last 5 years.
  - Unit tests on saved rows.
  - _Requirements: 2.1, 2.2, 2.3, 2.4_

- [x] 6. Golden set fixtures + source switch — 60 min
  - Pick 3–5 addresses (many records / moderate / open Class C / empty).
  - `scripts/record-fixtures.ts`, `fixtures/golden/<slug>/`, `index.json`.
  - `lib/data/source.ts`: `DATA_SOURCE=live|fixtures`, `Promise.allSettled`, fixture fallback.
  - Tests: fixtures mode makes no network calls.
  - _Requirements: 2.5, 2.8, 2.9_

## Day 2 (Dec 2) — rule engine, evidence, first real tour (≈4.5 h)

- [x] 7. Evidence model, facts and the "no claim without a record" validator — 60 min
  - `lib/tour/types.ts`, `facts.ts` (`computeFacts`, `formatMonthYear`), `validate.ts`.
  - Unit tests per validator rule; property tests P4, P7.
  - _Requirements: 4.1, 4.2, 4.3, 4.5_

- [x] 8. Rule engine with `leaks-mold` and `heat-hot-water` — 75 min
  - `lib/rules/rules.ts`, `engine.ts` (`runRules`, try/catch per record, ordering).
  - Positive and negative matcher examples from fixture rows.
  - Property tests P1, P2, P3, P5, P6.
  - _Requirements: 3.1, 3.3, 3.4, 3.5, 3.6, 3.7, 3.8, 3.9_

- [x] 9. Tour screen end to end on one golden address (unstyled) — 60 min
  - Playbook: get one ugly end-to-end flow before adding more rules.
  - `build-tour.ts` (fetch → rules → validate → drop+log), `tour/page.tsx`, `loading.tsx`, `StopCard` with "Stop N of M", `EvidenceList` via `<details>`.
  - _Requirements: 4.4, 5.1, 5.2, 5.3, 5.10_

- [x] 10. Remaining rules: `pests`, `class-c-open`, `electrical-fire-gas` — 60 min
  - Matchers + templates + matcher examples; property tests still pass.
  - _Requirements: 3.2_

- [x] 11. Golden-set check wired to the hook — 30 min
  - `scripts/golden-check.ts`, `fixtures/golden/expected.json`, `--update` flag.
  - Prove the hook: break a matcher on purpose, show the hook report the lost evidence, revert (screenshot for the video).
  - _Requirements: 8.4, 8.5_

## Day 3 (Dec 3) — finish MVP, style, deploy (≈4.5 h). Feature freeze at end of day.

- [x] 12. DOB complaints — timebox 90 min, cut if over
  - Extract category codes from the official PDF into `dob-categories.ts` (only codes present in the PDF).
  - `lib/data/dob-complaints.ts` (BIN query, `MM/DD/YYYY` parsing, 5-year filter in code).
  - Map verified codes into `leaks-mold`, `heat-hot-water`, `electrical-fire-gas`; update fixtures and `expected.json`.
  - _Requirements: 2.1, 2.2, 2.3, 3.2_

- [x] 13. Summary header, freshness, notes, disclaimer — 30 min
  - Counts by dataset and rule, per-dataset "records as of", fixture banner, truncation and failed-dataset notices, old-violations note, disclaimer.
  - _Requirements: 2.5, 2.6, 5.4, 5.5, 5.6, 5.7_

- [x] 14. Empty and error states — 45 min
  - "No ghosts on record. Still check these basics." + general checklist labeled as general.
  - Error table from design §9; bad BBL/BIN guard.
  - _Requirements: 1.3, 1.5, 4.6, 5.8_

- [x] 15. Costume styling, mobile-first — 75 min
  - Dark theme, lantern accent, ghost icons, reduced motion, 360 px check, AA contrast.
  - Take screenshots for Devpost as you go.
  - _Requirements: 5.9, 7.1, 7.2_

- [x] 16. Production deploy + phone test on 3 golden addresses ⚠ — 30 min
  - _Requirements: 8.6_

## Day 4 (Dec 4) — demo, docs, submit (≈4 h). No new features.

- [x] 17. Pick the demo building and polish the screens it shows — 45 min

- [x] 18. README (setup, architecture diagram, screenshots, license) + Devpost draft — 60 min
  - Done (2026-12-02): README rewritten (badges, screenshots in `docs/screenshots/`, Mermaid architecture, setup, env, tests, Kiro section); Devpost draft `docs/devpost.md`; shot-by-shot video script for a separate harness `docs/demo-video/SCRIPT.md`.

- [x] 19. KIRO_USAGE.md write-up / blog draft (specs, steering, hooks, MCP, vibe vs spec) — 30 min
  - Done (2026-12-02): `docs/kiro-writeup.md`.

- [x] 20. Record the video (target 2:00–2:30, under 3:00) and upload to YouTube — 60 min
  - Problem ≤ 15 s; product on screen by ~0:20; Kiro segment ~45 s; licensed or no music.
  - Keep a full-flow screen recording as a backup.
  - Done (2026-12-04): built by the user's Codex harness from `docs/demo-video/CODEX-PROMPT.md`, user's own voice-over; https://www.youtube.com/watch?v=GOkFMkgc_Xs

- [ ] 21. Submit on Devpost by Dec 4, 10:30 PM IST (30-min buffer before the 11 PM target) — 15 min
  - Run `npm run check:submission` first.

## Optional (only if every task above is done)

- [ ]* 22. AI polish with validation ⚠ (provider and SDK choice) — timebox 90 min
  - `lib/ai/rephrase.ts`, `AI_POLISH` flag, 5 s timeout, validator + "no new tokens" gate, template fallback.
  - Property test: any AI output that adds a number is rejected.
  - _Requirements: 6.1, 6.2, 6.3, 6.4, 6.5_

- [x]* 23. "This flat" filter — timebox 2 h, cut if over (user-requested, Dec 1)
  - Keep HPD `apartment`/`story` on `EvidenceRecord`; `?apt=` input; "This flat" stop first, HPD-only, own template, validated.
  - No-match note "No unit-level records. The building stops still apply." Golden case apt 154 at 2182 Barnes Ave.
  - Property test: every record in the This-flat stop has that apartment.
  - _Requirements: 9.1–9.7_

- [x]* 24. Ghost age fix — timebox 1 h, cut if over
  - `oldestOpenDate` and `winters` in `StopFacts`, `computeFacts` and the validator recompute.
  - Heat line shows the winters pattern; facts line adds "Oldest still open: since <Mon YYYY>". Month-year only.
  - _Requirements: 10.1–10.5_

- [x]* 25. Broker comebacks — timebox 2 h, cut if over
  - 5 broker lines, template replies from the target stop's facts, `validateText`, no number words, fallback line.
  - Property test: every number and date in a reply is in the stop's evidence.
  - _Requirements: 11.1–11.4_

Feature freeze for tasks 23–25: end of Dec 3.

## Design pass (user-requested, Dec 1). Build 26–30 in order before task 18. Feature freeze end of Dec 3.

- [x] 26. Guided tour + checklist — timebox 2 h, cut if over
  - Load skill `mobile-native` first; apply its fixes to the sticky bar, tap targets, safe areas and the apt input.
  - `lib/tour/progress.ts` (pure, tested); sticky "Stop N of M" bar, "Next stop", "Done looking"/"Reopen", "N/M cleared"; `sessionStorage` per tab.
  - Plain list without JavaScript; apt input via `next/form` (no full reload), autofocus when empty; `?apt=` links still work.
  - _Requirements: 12.1–12.8_

- [x] 27. Card hierarchy + mini design system — timebox 1.5 h, cut if over
  - `@theme` severity/spacing/radius tokens; `Card`, `Disclosure`, `TextLink` replace repeated markup; high cards dominant; inline SVG room icons.
  - _Requirements: 13.1–13.3_

- [x] 28. Motion + data view — timebox 1.5 h, cut if over
  - Load skill `choreograph` first; cast lead/support roles before timing; one entrance per container; no uniform stagger; nothing blocks a tap; survives interruption; all off under reduced motion.
  - Flashlight glow on current stop, card entrance, checkmark morph, lantern swing; open-vs-closed bar + oldest-open marker from `lib/tour/viz.ts`; skeleton cards; illustrated empty state; debounced address suggestions.
  - Before committing: ask the user to run `/review-animations` on the diff; fix every finding or say why not.
  - _Requirements: 14.1–14.6_

- [x] 29. Focus pass: one core thing per screen, under 3 taps (user-requested, Dec 1) — timebox 1.5 h, cut if over
  - Home: the address search is the screen; one demo link under it; the demo-building list only when the address lookup fails.
  - Tour: with JavaScript, only the current stop is open (accordion); the others are title rows that open on tap. Done looking opens the next stop.
  - Strip duplicates: BBL/BIN/HPD Online move into the "records checked" disclosure; one meta row per card; the data view shrinks to one thin bar (its caption, marker and timeline repeated the facts line); jump link and apt autofocus go; the apt form is one compact row.
  - _Requirements: 16.1–16.5_

- [x] 30. Read-aloud + print — timebox 45 min, cut if over
  - "Read this stop" on the open stop only (Web Speech API, hidden when unsupported, validated Look/Ask only); print stylesheet with high-priority stops only.
  - _Requirements: 15.1–15.3_

## Redesign (user-requested, Dec 1, before task 18)

- [x] 31. Card deck redesign (Jobs/Ive direction) — timebox 2.5 h, cut if over
  - Load skill `apple-design` first. New tokens and system font; home, tour, records, loading, empty and error screens restyled.
  - One stop card at a time with its broker comebacks inside; closing card; Back / Done, next / progress segments; no-JS plain list; print unchanged.
  - Pure `comebacksFor`, `looseComebacks`, `prevStop` with tests.
  - _Requirements: 17.1–17.6_

- [x] 32. Web + mobile layouts — timebox 1.5 h, cut if over
  - Skill `ask-emil` → `emil-design-eng`. Two-column desktop tour with sticky sidebar navigator; phone layout unchanged below lg; hover-only-on-hover devices; ←/→ keys without animation; wide home.
  - _Requirements: 18.1–18.5_

- [x] 33. Ghost guide: interactive scratchboard art (skill `anidoodle`) — timebox 4 h, cut to the home hero if over
  - Brief: `.kiro/specs/ghost-tour/anidoodle-brief.md`. Look still → user approval → all states → gate + replay → fresh critic → final approval.
  - Port the piece into `src/components/GhostGuide.tsx` (client, lazy, canvas, aria-hidden), static fallback image, reduced-motion still.
  - Progress (2026-12-02): look still approved; interactive piece built in `~/art` (`src/canvas-core/ghostGuide.ts`, preview `out/ghost-home.html`); replay gate 21/22; critic rounds 1–2 done, round-3 fixes listed in `~/art/ledger.md`. Not yet ported into the app.
  - Done (2026-12-02): critic round 3 "ship with fixes"; its two P1s (head identity, shrug neck) fixed and checked on crops. Ported: engine in `src/lib/art/` (Apache-2.0 notice + LICENSE), `GhostGuide.tsx` (idle-time dynamic import, still `/ghost-guide.png` for first paint, no-JS and reduced motion), home states from `AddressSearch` (busy, error, idle) and `data-ghost-leave` links (leaving), demo-link lantern swing removed. Closing card (all cleared) and empty state use stills of the same piece (cheer, searching), not live canvases, to keep one moving thing per screen and the tour page light. Open P2s: hem line, fist, small focus reach on phone.

Skipped by decision: sound, persistent recent buildings, floorplan/3D/AR, an invented "scariest" ranking.

## Colour (user-requested, Dec 2)

- [x] 34. Proof colour direction — full-app UI/UX pass (user: "current color pattern is looking like shit"; new R19 + design.md §22, written before the code)
  - Skills first: `ask-emil` → `emil-design-eng` for the review format and interaction rules; `huashu-art-motion` §色板 for "one palette per screen"; `hackathon-playbook` (`search_playbook` on demo polish) to frame why this matters for judging. Recon found all 14 text pairs already passing WCAG AA, so the fix was aesthetic: amber was on every link, bullet and secondary control, and the high-severity red radial washed each card pink.
  - Skill `prototype`: three diverging directions (Quiet Ledger / Lantern / Proof) built behind a picker at `/prototypes/palette` — one markup, tokens only, PICKER.md chrome verbatim, `?v=N` persistence, 1–3/←→/R keys. User picked **Proof**; prototype surface deleted per Hard Rule 5.
  - Promoted: two accents with two jobs (`accent` = the one primary action per screen, focus ring, cleared tick; `proof` = a link to a city record), severity demoted from a colour wash to eyebrow + card edge + open bar, `sev-medium` moved off `#ffd60a` (1.06:1 from amber → 1.51:1), radius 24/16 → 14/12, warm-neutral inks, a rule under *Read this stop*, `TextLink` `tone="proof"|"nav"`.
  - `tests/design-rules.test.ts` grew from 1 check to 6: it parses `@theme` and asserts every text pair ≥ 4.5:1, black-on-accent ≥ 4.5:1, severity/accents ≥ 1.3:1 apart in luminance, and proof ≥ 50 sRGB-distance from each neutral (hence the two different metrics — lightness for the warm family, hue against neutrals). The first draft of that test failed, which is how the metric split got written down.
  - Verified: `npm test` 209 + 6 design checks, `npm run golden` OK, `eslint` and `tsc` clean, and a headless-Chromium audit of home/tour/records/empty/error found **zero** text pairs below their AA threshold and no console errors.
  - _Requirements: 19.1–19.4_

## Less friction (user-requested, Dec 3)

- [x] 35. Find the building from my location — timebox 1.5 h, cut if over
  - `reverseGeocode` + `isInNyc` in `lib/data/geosearch.ts`, distance kept by the parser; `POST /api/resolve` (point in the body, never in a URL); "Use my location" under the search field; plain errors; nothing stored or logged.
  - Tap path: home → Use my location → building → tour (2 taps).
  - _Requirements: 20.1–20.5_
