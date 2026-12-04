# Design: Ghost Tour

## 1. Architecture

One Next.js (App Router) app on Vercel. External calls happen only on the server.

```
Phone browser
   │  1. type address
   ▼
src/app/page.tsx ──fetch──▶ /api/resolve?q=…  ──▶ lib/data/geosearch.ts ──▶ geosearch.planninglabs.nyc
   │  2. pick candidate (bbl, bin, label)
   ▼
src/app/tour/page.tsx  (server component, loading.tsx for the loading state)
   │  3. buildTourForBuilding({ bbl, bin, label })
   ▼
lib/data/source.ts ── live | fixtures ──┬─▶ hpd-violations.ts ─┐
                                        ├─▶ nyc311.ts ─────────┼─▶ lib/data/socrata.ts ──▶ data.cityofnewyork.us
                                        └─▶ dob-complaints.ts ─┘
   │  4. EvidenceRecord[] + DatasetStatus[] (freshness, errors, truncated)
   ▼
lib/rules/engine.ts  (pure)  ── rules.ts ──▶ CandidateStop[]
   │  5.
   ▼
lib/tour/facts.ts → templates render text from facts only
lib/tour/validate.ts  "no claim without a record"  ──✗──▶ drop stop + server log
   │  6. Tour
   ▼
(optional) lib/ai/rephrase.ts ──▶ validate again ──✗──▶ keep template text
   │
   ▼
Components: SummaryHeader, StopCard (+ EvidenceList toggle), EmptyState, Disclaimer
```

Why a server component for the tour instead of a client fetch to `/api/tour`: one less route, no client-side data plumbing, and the tour URL (`/tour?bbl=…&bin=…&label=…`) is shareable and works on refresh. `loading.tsx` covers R5.10.

## 2. Data layer (`src/lib/data`)

### 2.1 GeoSearch
`resolveAddress(text): Promise<BuildingCandidate[]>`
```ts
interface BuildingCandidate { label: string; borough: string; bbl: string; bin: string }
```
- Calls `/v2/search?text=…&size=5`; maps `properties.addendum.pad.{bbl,bin}`.
- Drops candidates missing BBL or BIN (R1.4) and de-duplicates by BIN (GeoSearch returns aliases such as "GRAND CONCOURSE" and "THE GRAND CONCOURSE" for the same building).

### 2.2 Socrata client
`sodaQuery(datasetId, params): Promise<Row[]>` and `datasetUpdatedAt(datasetId): Promise<string | null>`.
- Adds `X-App-Token` when `SOCRATA_APP_TOKEN` is set.
- 10 s timeout via `AbortController`. Uses Next `fetch` caching: rows `revalidate: 3600`, metadata `revalidate: 21600`.
- All SoQL values are escaped (single quotes doubled); BBL and BIN are validated as digits before use (10 and 7 digits) to prevent SoQL injection from the query string.

### 2.3 Fetchers and normalizers
Each fetcher exports a pure `normalize<Dataset>(rows): EvidenceRecord[]` (unit-tested on fixtures) and an I/O `fetch<Dataset>(building)`.

| Dataset | Query | id | date | status | summary | extra |
|---|---|---|---|---|---|---|
| HPD `wvxf-dwi5` | `bbl='…' AND (inspectiondate >= '<5y>' OR violationstatus='Open')` | `violationid` | `inspectiondate` | `violationstatus` | `novdescription` | `hpdClass` from `class` |
| 311 `erm2-nwe9` | `bbl='…' AND agency in('HPD','DOHMH') AND created_date >= '<5y>'` | `unique_key` | `created_date` | `status` | `complaint_type — descriptor` | `complaintType`, `descriptor` |
| DOB `eabe-havv` | `bin='…' AND (date_entered like '%/<year>' OR …)` for the 6 calendar years in the window, then the exact 5-year cutoff in code (date is text `MM/DD/YYYY`, so SoQL range compare is unreliable). Ordered by `complaint_number DESC`, re-sorted by date in code | `complaint_number` | parsed `date_entered` | `status` | category label from `dob-categories.ts`, or `Category <code>` if unknown | `dobCategory` |

All queries: `$order=<date> DESC`, `$limit=2000`. If 2000 rows come back, `truncated: true`.

Source URL per record: `https://data.cityofnewyork.us/resource/<datasetId>.json?<idField>=<id>`. This always resolves to the exact row, which is the strongest "proof" link available for all three datasets.

### 2.4 Source switch (`source.ts`)
```ts
interface RecordBundle {
  records: EvidenceRecord[];
  datasets: DatasetStatus[];   // one per dataset
  origin: 'live' | 'fixture';
  savedAt?: string;            // fixture capture date
}
interface DatasetStatus {
  dataset: DatasetId; name: string; pageUrl: string;
  ok: boolean; error?: string; count: number; truncated: boolean;
  updatedAt: string | null;    // from rowsUpdatedAt
}
```
- `DATA_SOURCE=fixtures` → read `fixtures/golden/<slug>/` (lookup by BBL in `fixtures/golden/index.json`).
- `live` → fetch all three with `Promise.allSettled` (R2.5). If every dataset fails and a fixture exists, return the fixture with `origin: 'fixture'` (R2.9).
- Fixtures store the raw API responses, not normalized records, so normalizers are exercised on real data.

## 3. Evidence model (`src/lib/tour/types.ts`)

```ts
type DatasetId = 'wvxf-dwi5' | 'erm2-nwe9' | 'eabe-havv';

interface EvidenceRecord {
  dataset: DatasetId;
  id: string;            // dataset-native record ID, never empty
  date: string;          // ISO yyyy-mm-dd
  status: string;        // verbatim from the record
  summary: string;       // verbatim text from the record (or official DOB label)
  sourceUrl: string;     // https://data.cityofnewyork.us/resource/…
  hpdClass?: 'A' | 'B' | 'C' | 'I';
  complaintType?: string;
  descriptor?: string;
  dobCategory?: string;
}

interface StopFacts {
  count: number;
  openCount: number;
  firstDate: string;     // ISO
  lastDate: string;      // ISO
  heatSeasonCount?: number;
}

interface Stop {
  ruleId: RuleId;
  area: string;          // "Bathroom & ceilings"
  icon: string;
  severity: 'high' | 'medium' | 'low';
  factsLine: string;     // "14 records, Mar 2022 – Jan 2026 (3 still open)"
  look: string;
  ask: string;
  facts: StopFacts;
  evidence: EvidenceRecord[];   // newest first
  textSource: 'template' | 'ai';
}

interface Tour {
  building: BuildingCandidate;
  stops: Stop[];
  countsByDataset: Record<DatasetId, number>;
  countsByRule: Partial<Record<RuleId, number>>;
  datasets: DatasetStatus[];
  origin: 'live' | 'fixture';
  savedAt?: string;
  generatedAt: string;
}
```

Summaries are always verbatim record text (or the official DOB label), so the evidence list never paraphrases a record.

## 4. Rule engine (`src/lib/rules`)

### 4.1 Rule shape
```ts
interface Rule {
  id: RuleId;
  area: string; icon: string;
  matches(r: EvidenceRecord): boolean;           // pure, total (never throws)
  severity(facts: StopFacts, ev: EvidenceRecord[]): Severity;
  look(f: StopFacts): string;                    // template; numbers only from f
  ask(f: StopFacts): string;
}
```
`runRules(records) → Stop[]`: for each rule, filter records with a try/catch around `matches` (R3.8), skip if empty (R3.4), compute facts, render text, validate, sort (R3.7). Records may match more than one rule (an open Class C mold violation appears in `leaks-mold` and `class-c-open`).

### 4.2 Matchers
Matching runs on an uppercase haystack of `summary + complaintType + descriptor`.

| Rule | HPD violations (`novdescription`) | 311 (`complaint_type` / `descriptor`) | DOB (`complaint_category`) | Severity |
|---|---|---|---|---|
| `leaks-mold` | `/LEAK|MOLD|MOULD|PLASTER|WATER DAMAGE|DAMP|SEEP/` | `WATER LEAK`; `PAINT/PLASTER`; `UNSANITARY CONDITION / MOLD`; `PLUMBING` with leak-ish descriptor | `94` Plumbing: Defective/Leaking/Not Maintained | high if any open, else medium |
| `heat-hot-water` | `/\bHEAT\b|HOT WATER/` | `HEAT/HOT WATER`; `PLUMBING / RADIATOR`, `STEAM PIPE/RISER` | `58` Boiler: Defective/Inoperative/No Permit | high if ≥3 in heat season, else medium |
| `pests` | `/ROACH|MICE|MOUSE|RAT\b|RATS|BEDBUG|BED BUG|VERMIN|PEST/` | `UNSANITARY CONDITION / PESTS`; `Rodent` | none | medium (high if any open) |
| `class-c-open` | `hpdClass === 'C' && status === 'Open'` | none | none | high |
| `electrical-fire-gas` | `/ELECTRIC|OUTLET|WIRING|GAS|SMOKE DETECTOR|CARBON MONOXIDE|FIRE/` | `ELECTRIC`; `SAFETY / SMOKE DETECTOR`, `CARBON MONOXIDE DETECTOR`, `FIRE ESCAPE`; `GENERAL / COOKING GAS` | `3A`, `59`, `60`, `61` (electrical), `65` (gas piping), `56` (boiler fumes/CO), `52` (sprinkler) | high if any open, else medium |

Exclusions to avoid false matches: `leaks-mold` ignores "HOT WATER"; `electrical-fire-gas` ignores "LEAD-BASED PAINT" and "FIREPLACE" is not special-cased (it is a fire-safety item). The rule test suite holds one positive and one negative example per matcher, taken from real fixture rows.

### 4.3 Templates
Templates are functions of `StopFacts` only. They contain no digits. Examples:
- `leaks-mold` look: "Look up at the bathroom and kitchen ceilings and under the sink for stains, bubbling paint or soft plaster."
- `leaks-mold` ask: "The city has {count} leak or mold records here, the latest in {lastMonthYear}. What was fixed, and when?"
- `heat-hot-water` ask: "There are {count} heat or hot-water records, {heatSeasonCount} in heating season. Who do I call when the heat goes out, and how fast do they come?"
- `class-c-open` ask: "The city lists {openCount} immediately hazardous violations as still open. Have they been fixed, and can I see the paperwork?"

`factsLine`: `"{count} records, {firstMonthYear} – {lastMonthYear}"` plus `" ({openCount} still open)"` when `openCount > 0`. When first and last month match: `"{count} record(s), {lastMonthYear}"`.

Month-year format: `Jan 2026` (UTC, `en-US`, short month), produced only by `formatMonthYear` in `facts.ts`.

### 4.4 Ordering
Severity (high → low), then `count` descending, then the rule order above. Stops are labeled "Stop N of M" in that order.

## 5. "No claim without a record" validation (`src/lib/tour/validate.ts`)

`validateStop(stop): { ok: true } | { ok: false; reason: string }`

1. **Evidence exists:** `evidence.length ≥ 1` (R4.1).
2. **Evidence is traceable:** every record has non-empty `id`, an ISO `date`, and a `sourceUrl` that starts with `https://data.cityofnewyork.us/` and contains the record's `id` (R4.2).
3. **Facts match evidence:** `stop.facts` equals `computeFacts(stop.evidence)` (recomputed, not trusted) (R4.5).
4. **Every number in text is allowed:** extract all digit runs from `factsLine + look + ask` (regex `\d+`). Each must be in the allowed set (R4.3):
   - `count`, `openCount`, `heatSeasonCount`;
   - the year of every evidence date;
   - record IDs of the stop's evidence (so a future "see violation 19495465" line is allowed).
5. **Every month-year in text is allowed:** each `(Jan|Feb|…|Dec) \d{4}` must equal `formatMonthYear` of some evidence date.
6. **Number words:** reject number words ("three", "dozens", "several hundred") in text, since they bypass the digit check. Templates use digits only.

`buildTour` runs `validateStop` on every stop; failures are dropped and logged with `ruleId` and `reason` (R4.4). The UI only receives validated stops.

The same function gates AI output (section 7), with one extra check: AI text may not contain a digit run or capitalized word sequence that is absent from the template text and facts.

### Property tests (fast-check)
Arbitraries generate `EvidenceRecord`s from realistic pools (real summaries and complaint types from fixtures) mixed with junk (empty strings, missing fields, bad dates, huge IDs, unicode).
- P1: `runRules` never throws for any array of arbitrary (including malformed) records.
- P2: every stop returned has `evidence.length ≥ 1` and passes `validateStop`.
- P3: every digit run in stop text is in the allowed set (independent re-implementation of rule 4 in the test).
- P4: `facts.count === evidence.length` and `lastDate` is the max evidence date.
- P5: determinism: `runRules(xs)` deep-equals `runRules(shuffle(xs))` after sorting evidence.
- P6: a rule with no matching records produces no stop.
- P7 (validator negative): injecting any extra number into a valid stop's text makes `validateStop` fail.

## 6. Golden set
- 3–5 real addresses chosen on Day 1: one with many records across categories (demo building), one moderate, one with Class C open, one with no matching records (empty state).
- `scripts/record-fixtures.ts <address>…` saves the GeoSearch response, the three raw dataset responses and dataset metadata to `fixtures/golden/<slug>/`, plus `index.json` (slug, BBL, BIN, label, savedAt).
- `scripts/golden-check.ts` (`npm run golden`) runs fixtures through `runRules` and compares, per building and rule, the set of evidence IDs to `fixtures/golden/expected.json`. It reports: stops that disappeared, stops that lost evidence IDs (listing them), and new stops. Exit 1 on any loss. `npm run golden -- --update` rewrites `expected.json` after a deliberate change.

## 7. Optional AI polish (`src/lib/ai/rephrase.ts`, last task)
- Off unless `AI_POLISH=1` and an API key are set. Provider chosen with the user before building.
- Input: the stop's template `look`, `ask` and `facts` only (no raw records, no address). Output: JSON `{ look, ask }`.
- 5 s timeout per tour (one batched call). Each stop's AI text goes through `validateStop` plus the "no new tokens" check. Any failure → template text for that stop, `textSource: 'template'`.

## 8. UI
- `/`: search box, candidate list as large tap targets, golden-set demo links underneath.
- `/tour`: `SummaryHeader` (address, BBL, BIN, counts by dataset and by stop, per-dataset "records as of", fixture banner, failed-dataset notices, truncation notice), `StopCard` list, `EmptyState` with the general basics checklist, `Disclaimer` and the "old violations may still show as open" note.
- `EvidenceList` uses `<details>/<summary>` ("🔗 see records") so it works without JavaScript and is accessible by default. Shows the 10 newest records with a "show all N" control.
- Costume: dark slate background, warm lantern-amber accent, a small ghost SVG per stop, a soft radial "flashlight" glow behind the header. Contrast checked to WCAG AA. Animations respect `prefers-reduced-motion`.

## 9. Errors

| Case | Behaviour |
|---|---|
| Address resolves to nothing | R1.3 message |
| GeoSearch down | R1.5 message + golden-set links |
| BBL/BIN in query string not digits | 400-style "That building link looks broken" page, no API calls |
| One dataset fails | Tour from the rest + notice (R2.5) |
| All datasets fail, fixture exists | Fixture tour with banner (R2.9) |
| All datasets fail, no fixture | "City records are not reachable right now" + retry |
| Stop fails validation | Dropped, server log (R4.4) |

## 10. Kiro hooks (`.kiro/hooks/`, v1 JSON)
- `test-on-save.json`: `PostFileSave` on `src/lib/(data|rules|tour)/` → `npm test --silent`.
- `golden-on-rule-change.json`: `PostFileSave` on `src/lib/rules/` → `npm run golden`.
- `submission-guard.json`: `PreToolUse` on shell → `scripts/check-submission.sh --hook` (only acts on `git commit`; exit 2 blocks it). Also exposed as `npm run check:submission` and a `Manual` hook.

Note: Kiro file hooks fire on agent-made changes, not manual edits. For manual edits, run `npm test` / `npm run golden` directly.

## 11. "This flat" filter (task 23, R9)
- `normalizeHpd` adds `apartment` and `story` (trimmed, verbatim, omitted when empty) to `EvidenceRecord`. The evidence list shows them ("Apt 154 · Story 1").
- `parseApt(raw)` (`lib/tour/flat.ts`): trims, returns `null` unless it is 1–12 chars of `[A-Za-z0-9 /-]` (R9.6). It never reaches SoQL; filtering is in code.
- `buildFlatStop(records, apt)` (pure, `lib/rules/flat.ts`): HPD records whose `apartment.trim().toUpperCase()` equals `apt.toUpperCase()`, deduped and sorted; `ruleId: "this-flat"`, `area: "This flat"`, `scope: "HPD violations for this unit"`; severity high if any open, else medium. Templates use `StopFacts` only and never print the apartment number, so the validator needs no new allowed numbers.
- `assembleTour(..., { apt })` validates the flat stop like any other and puts it first. `tour.flat = { apt, note }`, where `note` is `"No unit-level records. The building stops still apply."` when nothing matched (R9.5), else `null`.
- `StopId = RuleId | "this-flat"`. Tour and records links carry `apt`.
- Golden: `golden-check.ts` adds a unit case `2182-barnes-ave-bronx@154`, compared like any building.

## 12. Ghost age (task 24, R10)
- `StopFacts` gains `asOf` (tour day, ISO), `oldestOpenDate` (ISO or `""`) and `winterStarts` (sorted start years of heat seasons with ≥1 record, among the 3 most recent seasons as of `asOf`). `winters = winterStarts.length`.
- Heat season with start year Y runs Oct 1 Y – May 31 Y+1. The most recent season as of a date is the current one (Oct–May) or the one that ended in May (Jun–Sep).
- `computeFacts(evidence, asOf)`. `validateStop(stop, asOf?)` recomputes all facts with `stop.facts.asOf` and, when `asOf` is given, rejects a stop computed for another day. `allowedNumbers` adds `winters` and both years of each season in `winterStarts` (derived from evidence dates).
- Facts line: `"… (3 still open). Oldest still open: since Mar 2022."` Heat ask: `"… in 2 recent winters (2024–2025, 2025–2026)."` or `"none in the recent winters."`. Heat severity: high when `winters ≥ 2`.

## 13. Broker comebacks (task 25, R11)
- `lib/tour/comebacks.ts`, pure: `buildComebacks(stops) → Comeback[]` (`{ id, line, reply, stopArea | null }`), stored on `Tour`.
- Target stop per line: "That was fixed" → stop with most open records, else the top stop; "All old buildings have that" → top building stop (not "This flat"); "We never had a heat problem" → `heat-hot-water`; "It's just dust" → `pests`, else `leaks-mold`; "The landlord is great" → `class-c-open` if it has open records, else the stop with most open records.
- Each reply is a question built from the target stop's facts, run through `validateText(reply, stop)`; no target or a failed check → `"No record either way, so just ask for proof."` (R11.4). Property test: every number and month-year in every reply is allowed by its target stop.
- UI: an "If the broker says…" section with a `<details>` per line, so it works without JavaScript.

## 14. Guided tour (task 26, R12)
- Pure `lib/tour/progress.ts`: `parseCleared(raw, order)` (drops unknown or duplicate IDs, never throws), `nextStop(order, cleared, current)` (first uncleared after `current`, wrapping; `null` when all cleared), `clearedCount`. Unit and property tests.
- Client `GuidedTour` provider (`src/components/GuidedTour.tsx`) holds `current` and `cleared`; cleared IDs live in `sessionStorage` under `ghost-tour:cleared:<bin>`, read through `useSyncExternalStore`, so the server snapshot is "no JS" and nothing renders differently until hydration.
- `StopCard` stays a server component. It passes its title row and its body (facts, Look, Ask, records) to a client `GuidedStop` as two props; `GuidedStop` hides the body when cleared and adds "Done looking" / "Reopen". Without JavaScript the body is always shown and no buttons render.
- `ProgressBar`: `position: sticky; bottom: 0` inside the stop-list wrapper (thumb reach, and it leaves with the list), `padding-bottom: env(safe-area-inset-bottom)`. When all are cleared, the button becomes "What to say ↓" to the broker comebacks.
- `FlatForm` uses `next/form` with `action="/tour"`: client-side navigation with JavaScript, plain GET without. `autoFocus` only when no `apt` is set. The flat stop is still built and validated on the server, so no validation runs in the browser.
- Mobile baseline (skill `mobile-native`): `viewport-fit=cover`, `interactive-widget=resizes-content`, tap highlight off on `html`, `touch-action: manipulation` and `user-select: none` on controls, `:active` press feedback, inputs ≥ 16 px, `min-h-11` (44 px) tap targets. Zoom is never disabled. Overscroll stays default: the tour is a scrolling document, so pull-to-refresh is welcome.

## 15. Card hierarchy and tokens (task 27, R13)
- `@theme` tokens: `--color-sev-high|medium|low` (+ `-ink` text shades), `--radius-card`, `--spacing-card`.
- `Card` (`tone`: severity or neutral), `Disclosure` (`<details>` with the chevron, ≥ 44 px summary), `TextLink` (amber, underlined, external links open in a new tab with `rel="noopener noreferrer"`).
- High cards: thicker severity edge, faint severity tint, larger title. Medium and low: hairline border.
- `Icon` gains `bathroom`, `radiator`, `kitchen`, `outlet` (and keeps `alert`); `rules.ts` icon names switch to them.

## 16. Motion and data view (task 28, R14)
- Roles decided before timing with skill `choreograph`; values recorded in the task's commit.
- `lib/tour/viz.ts`: `stopViz(facts)` → `{ openPct, oldestOpen: { pct, label } | null }`. `pct` places `oldestOpenDate` between `firstDate` and `asOf`; `label` is `formatMonthYear(oldestOpenDate)`, which the facts line already shows. The bar caption is "`openCount` of `count` still open", so no new number appears.
- CSS-only motion (no animation library), all inside `@media (prefers-reduced-motion: no-preference)`. Animations use `transform` and `opacity` only and never `pointer-events: none`.
- `loading.tsx` renders skeleton cards; `EmptyState` gets an inline SVG illustration.
- `AddressSearch` suggests after 300 ms of no typing, with an `AbortController` per request. Suggestions appear with no animation (they change on every pause in typing).

Timeline (ease-out `cubic-bezier(0.23, 1, 0.32, 1)` throughout):

| Event | Element | Role | Starts | Duration | Motion |
|---|---|---|---|---|---|
| Tour load | Stop 1 | Lead | 0 ms | 300 ms | fade + 10 px rise |
| Tour load | Stop 2 | Support | 50 ms | 260 ms | fade + 6 px rise |
| Tour load | Stop 3 | Support | 80 ms | 240 ms | fade + 4 px rise |
| Done tap | Tick | Lead | 40 ms | 220 ms | stroke draws in |
| Done tap | Ring fill, flashlight glow on next stop | Decoration | 0 ms | 180 / 240 ms | fade only |
| Home idle | Demo-link lantern | Attention loop | 2.5 s, every 8 s | ~1 s | damped 8° swing, paused on hover/focus |
| Loading | Lantern | Decoration | 0 ms | 1.1 s alternate | ±6° sway |

Static on purpose: the header and the list container (one entrance per container), stops 4+ (already below the fold), the collapsing card body (leaves at once so the next stop takes its place), the data bars (functional data), skeleton cards (the lantern is the one moving thing), address suggestions (high frequency).

## 17. Read-aloud and print (task 30, R15)
- Client `ReadAloud` button, on the open stop only, gets `{ area, look, ask }` from validated stops only; support is checked after mount (`"speechSynthesis" in window`), so the server render has no button.
- `@media print`: hide `[data-print="hide"]` and stops with `data-severity` other than `high`; white background, black text; a print-only line says "High-priority stops only."

## 18. Focus pass (task 29, R16)
- Tap paths: home → type → tap a suggestion → tour (1 tap). Home → demo link → tour (1 tap). Tour → apt → Show (1 tap). Tour → Done looking → next stop opens (1 tap). Proof: open stop → "See the records" → record (2 taps).
- `GuidedStop`: body shown when `!ready || id === current`. A closed stop's title row gets a full-row overlay `<button aria-expanded="false">` that makes it current. Cleared stops show a tick in the row. The open stop's button reads "Done looking", or "Mark not done" when it is cleared.
- Card meta row: "1/6 · High priority" (the sticky bar carries "Stop N of M" with JavaScript; the row keeps it for the no-JS list).
- `OpenBar`: one 6 px bar, aria-hidden, no text; the facts line carries the numbers. `stopViz` keeps `openPct` only.
- Home: title, one-line pitch, search, then "No address handy? Take the demo tour". `DemoLinks` render inside `AddressSearch` only on the lookup-failed error.

## 19. Card deck redesign (task 31, R17)
Direction (user: "channel Jobs and Ive"; skill `apple-design`): one thing on the screen at a time, type does the work, colour only where it means something.
- Tokens (`@theme`): canvas `#000`, surface `#1c1c1e`, surface-2 `#2c2c2e`, hairline `#38383a`, ink `#f5f5f7`, ink-2 `#a1a1a6`, ink-3 `#98989d`, accent (lantern) `#ffb340`, severity high `#ff6961`, medium `#ffd60a`, low `#a1a1a6`. Lowest text pair: ink-3 on surface-2, 4.85:1. Font: `system-ui` stack (SF Pro on iPhone); Geist removed. Large titles tracked `-0.02em`, leading 1.1; body 17 px.
- Home: wordmark, a large two-line headline, one pill search field with the submit arrow inside it (the primary action), suggestions as an inset grouped list, a quiet "Try the demo tour" text link.
- Tour: large-title address header, a one-line "N city records checked" disclosure, the flat field as one pill row, then the deck.
- Pure helpers: `comebacksFor(comebacks, ruleId)` and `looseComebacks(comebacks)` in `lib/tour/comebacks.ts`; `prevStop(order, current)` in `lib/tour/progress.ts` (null current = closing card, so Back goes to the last stop).
- `GuidedTour` keeps `current` (a stop ID, or `"end"` for the closing card). `GuidedStop` renders its card only when current (with JS) and keys the card on the direction so the entrance replays. The bar: segments (cleared = filled accent, current = white, others = hairline; each a 44 px button labelled "Stop N: area"), Back, and "Done, next" (on the last uncleared stop: "Done, finish").
- Card anatomy: eyebrow (icon + "High priority" in the severity colour) · title (30 px semibold) · scope · facts line (ink-2) · open bar · **Look** and **Ask** as the hero (20 px ink) · Read aloud (quiet text button) · "If the broker says…" disclosures · "See the records (N)" disclosure.
- Tap paths: home → suggestion → tour (1). Demo link → tour (1). Done, next → next card (1). Open card → broker line → reply (1). Open card → See the records → record (2). Any stop → its segment (1).

Motion (cast first, skill `choreograph` rules from steering): lead = the incoming card, the only thing that moves on a step. Next: card enters from 24 px right + fade, 280 ms `cubic-bezier(0.23, 1, 0.32, 1)`; Back: from 24 px left. The outgoing card leaves at once (no exit), so a fast double tap just restarts the entrance from the new key. The bar, header and segments are static; the current segment changes colour only (150 ms). Tick on the closing card's rows draws in (existing `check-draw`). Lantern swing on the demo link stays. All inside `prefers-reduced-motion: no-preference`.

## 20. Web and mobile layouts (task 32, R18)
Skill `emil-design-eng` (via `ask-emil`): hover gated to hover-capable pointers (Tailwind v4 `hover:` already compiles to `@media (hover: hover)`), `cursor: pointer` restored on enabled buttons (v4 preflight sets `default`), no animation on keyboard-initiated moves.
- `lg` (≥ 1024 px): `Shell wide` (max-w-6xl). Grid `320px | 1fr`, gap 3.5rem. Sidebar `sticky top-8`: SummaryHeader, FlatForm, flat note, `DeckNav`. Card column `max-w-[680px]`.
- `DeckNav` (client, `hidden lg:block`, renders nothing before hydration): "N of M cleared", then one row per stop (tick or room icon, area, severity text for high) as buttons; current row `bg-surface` + `aria-current="step"`. Tapping a row = `go(id)`.
- `DeckBar`: segments `lg:hidden`. Below `lg` it is the sticky material bar; at `lg` it is an inline row under the card (no background, no blur), Back on the left, primary button auto width on the right, with a quiet "← →" key hint.
- Keys: `keydown` on window; ignored with modifiers, in inputs/textareas/selects and contenteditable. ← = `back()`, → = `next()` (moves only). Moves from keys set `dir = "key"`, which has no entrance class.
- Home: wordmark top; at `lg` the headline section centres vertically, headline clamps up to 4.5rem, pitch max-w-lg, search max-w-xl.
- Tap paths unchanged; desktop adds stop navigator row → that stop (1 click).

## 21. Ghost guide (task 33, brief `anidoodle-brief.md`)
- One interactive scratchboard piece, `src/lib/art/ghostGuide.ts`, on the anidoodle engine (`core`, `bake`, `input`, `host`; Apache-2.0, notice in each file). Pure in (tick, env, input log); the host owns the clock and the DOM.
- `src/components/GhostGuide.tsx`: a `/ghost-guide.png` still (frame 0) paints first and stays for no-JS and `prefers-reduced-motion`. Otherwise the engine is imported in idle time and mounted over the still; the canvas is `aria-hidden`, the box `pointer-events: none`.
- Inputs: the address field carries `data-anidoodle="search"` (focus, keys, its rect). `AddressSearch` calls `setGhostState` with busy (typing or a lookup pending), error (nothing found or a failed lookup) and idle. Any link with `data-ghost-leave` (suggestions, demo links) sends leaving.
- Placement: phone, right-aligned in the top gap, at most 200 px; from 1024 px, a 440 px column beside the headline. It is the home screen's only moving thing (the demo link's lantern swing is gone).
- Tour: stills of the same piece, the cheer pose on the closing card when every stop is cleared and the searching pose in the empty state.
- Tap paths unchanged (decorative; no new controls).

## 22. Colour: the Proof direction (user-requested, Dec 2, "current color pattern is looking like shit")

Recon was done first (skill `emil-design-eng` via `ask-emil`, and `huashu-art-motion` §色板 for one palette per screen): **all 14 text pairs in the old palette already passed WCAG AA**, so the complaint was aesthetic, not a failure. The real faults were that amber was on every link, bullet and secondary control — so the accent meant nothing and "Done, next" could not dominate — and that `[data-severity="high"]`'s red radial painted each card pink.

Per skill `prototype`, three genuinely different directions were built behind a picker at `/prototypes/palette` (identical markup, tokens only, picker chrome from PICKER.md verbatim): **Quiet Ledger** (near-black, amber reserved for the button, links neutral), **Lantern** (warm charcoal, amber for both, warm glow kept) and **Proof** (ink base, teal second accent for evidence, amber for actions). The user chose **Proof**; the prototype surface was then deleted (Hard Rule 5).

- **Tokens (`@theme`)**: canvas `#121417`, surface `#1e2226`, surface-2 `#2a2f35`, hairline `#3a4047`, ink `#f2efe8`, ink-2 `#a8a29a`, ink-3 `#9c968c`, accent `#f2b33d` (hover `#ffc755`), **proof `#5fb3a1`** (hover `#7fcfba`), sev-high `#ff7a68`, sev-medium `#c98f45`, sev-low `#9c968c`. Radius: card 14 px, field 12 px (was 24/16). Neutrals are warm-neutral gray instead of blue-biased (`#a1a1a6` → `#a8a29a`).
- **Two accents, two jobs**: `accent` = actions (the one primary button per screen, focus rings, the cleared tick, the lantern motif); `proof` = "this leads to a city record" (record and dataset links, scope line). Bullets, back links, secondary buttons, "Read this stop" and progress segments are neutral ink.
- **Severity stops carrying colour washes**: the lantern light is uniform `accent/0.06` at every severity; severity reads from the eyebrow, `Card`'s top edge (`ring-sev-high/30`) and the open bar. `sev-medium` moved off `#ffd60a` because it sat 1.06:1 from the old amber; it is now 1.51:1 from `accent`.
- **`TextLink` gains `tone`**: `proof` (default) or `nav` (neutral, for "Search for another address" and "Try again"). Neither is amber.
- **Card anatomy**: a `border-t border-hairline` rule after *Read this stop*, so the broker section and records no longer read as a continuation of the Ask line. `Comebacks` takes a `className` for the spacing.
- **Checked, not guessed**: `tests/design-rules.test.ts` re-derives every `@theme` token and asserts (a) all text pairs ≥ 4.5:1, (b) black on accent ≥ 4.5:1, (c) severity and the two accents ≥ 1.3:1 apart in luminance, (d) proof ≥ 50 sRGB-distance from each neutral. (c) and (d) use different metrics on purpose: severity/proof-against-accent separate by lightness because they are all warm; proof separates from neutrals by hue because it is deliberately matched in lightness to body text.
- Tap paths, motion, no-JS and print behaviour unchanged.

## 23. Find the building from my location (R20, user-requested Dec 3)

- **Data**: `reverseGeocode(lat, lon)` in `lib/data/geosearch.ts` calls `https://geosearch.planninglabs.nyc/v2/reverse?point.lat=&point.lon=&size=10` (verified 2026-12-03: features carry `properties.distance` in km and the same `addendum.pad.bbl/bin`). The same `parseGeoSearch` dedupes by BIN and drops placeholder BINs; it now keeps `distanceM` (metres) when present. `isInNyc(lat, lon)` is a bounding box (lat 40.47–40.93, lon −74.27 to −73.68); outside it the lookup is never made.
- **Route**: `POST /api/resolve` with `{lat, lon}` (same route file; POST because request logs record URLs, so the point must not be in one). Coordinates are rounded to 5 decimals (~1 m), validated, never logged; a reverse lookup keeps only buildings within 250 m (the NYC box includes parts of New Jersey); GeoSearch errors log only the status. Responses: `{candidates}`, `400 {error:"bad_point"}`, `422 {error:"outside_nyc"}`, `502 {error:"geosearch_unavailable"}`.
- **UI**: a neutral text button "Use my location" (location-pin icon added to `Icon.tsx`) under the search field. It renders only after mount and only where `navigator.geolocation` exists (no-JS and unsupported browsers see nothing). Tap → `getCurrentPosition` (high accuracy, 10 s timeout, maximumAge 60 s) → the existing `results` state, with each row's sub-line reading only "about 20 m away" (BBL/BIN wrapped to two lines on a phone and are in the tour's records disclosure anyway). Loading reuses the lantern swing (`busy`). Errors: denied → "Location is off for this site. Type the address instead."; unavailable/timeout → "Couldn't find your location. Type the address instead."; outside NYC → "That location isn't in New York City."; no building → the existing no-match line. Focus is never moved.
- **Tap paths**: home → Use my location → (browser permission) → tap a building → tour (2 taps). Typing paths unchanged.
- Tests: parser keeps distance and dedupes the reverse sample; `isInNyc` edges; `reverseGeocode` builds the URL, drops far buildings and never calls fetch for outside points; the route rejects bad/outside points.
