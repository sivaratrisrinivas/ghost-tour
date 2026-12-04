# Ghost Tour

**Before you view a rental flat in NYC, Ghost Tour turns the building's public records into a 10-minute walkthrough script: where to look and what to ask, with every line linked to the city record behind it.**

Built with [Kiro](https://kiro.dev) for Kiroween 2026 (Frankenstein track: three city datasets and an address service stitched into one thing a renter can use in a hallway).

![Next.js 16](https://img.shields.io/badge/Next.js-16-000?logo=nextdotjs) ![React 19](https://img.shields.io/badge/React-19-149eca?logo=react) ![TypeScript strict](https://img.shields.io/badge/TypeScript-strict-3178c6?logo=typescript) ![Tailwind CSS 4](https://img.shields.io/badge/Tailwind-4-38bdf8?logo=tailwindcss) ![Vitest + fast-check](https://img.shields.io/badge/tests-Vitest%20%2B%20fast--check-6e9f18?logo=vitest) ![No LLM required](https://img.shields.io/badge/LLM-not%20required-555) ![MIT](https://img.shields.io/badge/license-MIT-blue)

**Live:** https://ghost-tour-rho.vercel.app · **Demo tour:** [2182 Barnes Ave, Bronx, apt 154](https://ghost-tour-rho.vercel.app/tour?bbl=2043220025&bin=2049433&label=2182+BARNES+AVENUE%2C+Bronx&apt=154) · **Video:** [Watch the demo on YouTube](https://www.youtube.com/watch?v=GOkFMkgc_Xs)

| Home (phone) | A stop (phone) | The broker says "That was fixed" |
|---|---|---|
| ![Home on a phone: the scratchboard ghost above the headline and the address field](docs/screenshots/phone-home.png) | ![Stop 1, This flat: 149 HPD violations for apt 154, 137 still open, with Look and Ask lines](docs/screenshots/phone-stop-flat.png) | ![The comeback opens a reply built from the records: 187 leak or mold records still open, oldest since Jul 1996, with the record linked](docs/screenshots/phone-comeback.png) |

![Desktop tour: a sidebar with the building, apartment and the six stops beside one stop card](docs/screenshots/desktop-tour.png)

## The problem

NYC publishes every housing violation, 311 complaint and building complaint as open data. Tools like Who Owns What, Building X-Ray and Rentlogic turn that into a report to read at home. But renters see a flat in about 10 minutes, with a broker hurrying them and other people waiting in the hall. Nobody turns the records into what to do at the viewing itself.

## What it does

1. **Type the address** (NYC GeoSearch finds the building) and, optionally, the apartment.
2. **Get a stop-by-stop script**, one card at a time. Each stop is a room or a question: *This flat*, *Bathroom & ceilings*, *Smoke detector & outlets*, *Kitchen sink & cabinets*, *Radiators & hot water*, *Ask the broker*. Each card has a **Look** line (what to check with your own eyes) and an **Ask** line (what to say), plus the records behind it.
3. **Have an answer for the broker.** Under "If the broker says", tap a line like *"That was fixed"* and get a polite reply built from the records, for example: "The city still lists 187 leak or mold records as open, the oldest since Jul 1996. Could you show me the repair paperwork?" The reply links the exact record.
4. **Check the proof.** Every number links to the city's own record (Socrata JSON) and to the building's HPD Online page.

The one rule that overrides everything else: **no claim without a record.** A validator re-derives every number and date in a stop from that stop's own evidence and drops any stop that says something the records don't. A stop with zero evidence is never shown. General tips ("still check these basics") are labelled as general and contain no claims about the building.

## Key features

- **Records from three agencies, joined per building:** HPD Housing Maintenance Code Violations (`wvxf-dwi5`), 311 Service Requests (`erm2-nwe9`, HPD and DOHMH only) and DOB Complaints Received (`eabe-havv`), queried by BBL or BIN because no dataset has both keys.
- **A deterministic rule engine** with 5 rules (`leaks-mold`, `heat-hot-water`, `pests`, `class-c-open`, `electrical-fire-gas`). Each matcher was tested against real fixture rows, which caught traps like "PAINT METAL … HEAT RISER" (a paint order, not a heat problem) and "FILE ANNUAL BEDBUG REPORT" (paperwork).
- **"This flat":** violations filed for your unit. Apt 154 at the demo building has 149, with 137 still open.
- **Ghost age:** "Oldest still open: since Jul 1996", and heat complaints counted by winter.
- **Broker comebacks:** template replies with no LLM, checked by the same validator.
- **Honesty built in:** "records as of" dates per dataset, a saved-records banner when the city API is down, a note that old violations may still show as open after a fix, and a short disclaimer (no legal advice).
- **Made for a phone in a hallway:** one primary action per screen, at most 2 taps on every core path, a sticky Back / "Done, next" bar in thumb reach, read-aloud per stop, a print view, and inputs of at least 16 px instead of disabling zoom.
- **No address to remember:** "Use my location" lists the nearest NYC buildings (within 250 m, nearest first) to pick from, because GPS between tall buildings can be tens of metres off. The location is sent only in a POST body to the app's own route and on to NYC GeoSearch, never stored, logged or put in a URL.
- **Desktop for the night before:** a sticky sidebar with the stop navigator, and arrow keys to move between stops.
- **A ghost guide:** an interactive scratchboard ghost on the home page leans its lantern toward the address field, swings it while you type, shrugs when nothing is found, and drifts off when you pick a building. It is decorative (`aria-hidden`, never blocks a tap), loads after first paint, and falls back to a still image without JavaScript or under reduced motion.
- **Works without an LLM** and largely without JavaScript: the tour renders as a plain list.

## Architecture

```mermaid
flowchart LR
  U[Renter's phone] -->|address or location| H[Home page]
  H -->|/api/resolve| G[NYC GeoSearch<br/>address or GPS point → BBL + BIN]
  H -->|pick a building| T[/tour, server component/]
  T --> S{DATA_SOURCE<br/>live or fixtures}
  S -->|BBL| HPD[(HPD violations<br/>wvxf-dwi5)]
  S -->|BBL| R311[(311 requests<br/>erm2-nwe9)]
  S -->|BIN| DOB[(DOB complaints<br/>eabe-havv)]
  S -.->|API down| FX[(Saved golden fixtures)]
  HPD & R311 & DOB & FX --> N[lib/data normalizers<br/>→ EvidenceRecord]
  N --> E[lib/rules engine<br/>records → stops]
  E --> V[lib/tour/validate<br/>no claim without a record]
  V -->|valid stops only| B[buildTour → Tour]
  B --> UI[Stop cards, comebacks,<br/>summary header]
```

- `src/lib/data`: one file per source. It talks to the APIs and returns normalized `EvidenceRecord[]`; it never writes user-facing sentences.
- `src/lib/rules` and `src/lib/tour`: pure functions with no I/O (matchers, templates, facts, validator, tour assembly), so they can be property-tested.
- `src/components`: renders a `Tour` and never computes counts or dates itself.
- `src/lib/art`: the ghost guide (the [anidoodle](https://github.com/alexgreensh/anidoodle) engine, Apache-2.0, plus the ghost piece).
- All external calls run on the server. Socrata needs no key; `SOCRATA_APP_TOKEN` is optional.

## Getting started

Requires Node 20.9 or later (developed on Node 26) and npm.

```bash
git clone https://github.com/sivaratrisrinivas/ghost-tour.git
cd ghost-tour
npm install
cp .env.example .env.local     # optional
npm run dev                    # http://localhost:3000
```

| Variable | Default | What it does |
|---|---|---|
| `DATA_SOURCE` | `live` | `live` queries NYC Open Data, falling back to saved records for golden buildings if the API fails. `fixtures` uses only the saved golden set (no network). |
| `SOCRATA_APP_TOKEN` | empty | Optional. Raises Socrata rate limits; sent as `X-App-Token`. |

To try it offline: `DATA_SOURCE=fixtures npm run dev`, then open the demo tour from the home page.

## Tests

```bash
npm test               # 223 unit and property tests (Vitest + fast-check), no network
npm run test:rules     # rule engine and tour only
npm run golden         # each golden building's stops must keep their evidence IDs
npm run typecheck
npm run check:submission   # LICENSE present, .kiro tracked
```

Property tests check, among other things, that every stop has at least one record with an ID and a source link, that every number and date in stop text is derivable from that stop's facts, that inserting any unrelated number into any field makes a stop fail, and that the engine never throws on empty, missing-field or odd records.

## How it was built with Kiro

Spec first: `.kiro/specs/ghost-tour/` holds the requirements (EARS, R1 to R20), the design and the task list. Steering files in `.kiro/steering/` keep the product rule, the verified dataset IDs, the folder layout and the design rules in every session. Hooks in `.kiro/hooks/` run the tests and the golden check when the agent edits the data, rule or tour code, and block a commit if LICENSE is missing or `.kiro` is ignored. The hackathon-playbook MCP server was consulted at each phase. The full log, one line per step, is in [KIRO_USAGE.md](KIRO_USAGE.md), and the write-up is in [docs/kiro-writeup.md](docs/kiro-writeup.md), also published on [dev.to](https://dev.to/sachinsrinivas_sivaratri_/how-i-built-ghost-tour-with-kiro-nyc-rental-viewings-backed-by-city-records-369k).

## Data and limits

- Records come from NYC Open Data as published. They can be incomplete, late or wrong, and a fixed problem can stay "open" if the repair was never certified.
- The query window is 5 years (HPD also includes anything still open), with a limit of 2,000 rows per dataset; the UI says when the limit is hit.
- NYC only. No accounts, no saved tours. Not legal advice and not a building inspection.

## License

MIT, see [LICENSE](LICENSE). The ghost guide engine in `src/lib/art/` is from anidoodle, Apache-2.0, see [src/lib/art/LICENSE](src/lib/art/LICENSE).
