# Devpost draft: Ghost Tour

Paste each section into the Devpost form. Images are in `docs/screenshots/`. For the architecture image, take a screenshot of the Mermaid diagram as GitHub renders it in the README and add it to the image gallery. The video is at https://www.youtube.com/watch?v=GOkFMkgc_Xs.

**Tagline (max 200 chars):** Before you view a rental flat in NYC, Ghost Tour turns the building's city records into a 10-minute walkthrough script: where to look, what to ask, and the record behind every line.

## Inspiration

Apartment 154 at 2182 Barnes Avenue in the Bronx has 137 housing violations still listed as open with the city, and the oldest dates from July 1996 ([the records](https://data.cityofnewyork.us/resource/wvxf-dwi5.json?bbl=2043220025&apartment=154&violationstatus=Open)). All of that is public on NYC Open Data. None of it helps the person standing in that flat's kitchen with a broker saying "that was fixed" and three other people waiting in the hall.

Tools like Who Owns What, Building X-Ray and Rentlogic already turn these records into reports to read at home. I wanted the records at the moment they matter: the 10-minute viewing, on a phone, in one hand.

## What it does

- Type an NYC address (and, if you know it, the apartment). NYC GeoSearch finds the building.
- Ghost Tour pulls 5 years of HPD housing violations, 311 complaints (HPD and DOHMH) and DOB complaints for that building. It runs a deterministic rule engine over them and returns a short tour, one card per stop: *This flat*, *Bathroom & ceilings*, *Smoke detector & outlets*, *Kitchen sink & cabinets*, *Radiators & hot water*, *Ask the broker*.
- Each card says what to **Look** at ("look up at the bathroom and kitchen ceilings and under the sink for stains, bubbling paint or soft plaster") and what to **Ask**, with the facts behind it ("391 records, 187 still open, oldest open since Jul 1996").
- **Use my location** finds the building you're standing outside, so there's no address to remember: it lists the nearest NYC buildings to pick from, since GPS between tall buildings can be off.
- **If the broker says** gives a polite reply to common deflections. For example, *"That was fixed"* → "Thanks. The city still lists 187 leak or mold records as open, the oldest since Jul 1996. Could you show me the repair paperwork or the HPD dismissal for those?", with the record linked.
- Every number links to the city's own record.
- It also shows "records as of" dates per dataset and a note that old violations can stay open after a fix. A building with nothing on record gets an honest empty state: "No ghosts on record. Still check these basics."
- An interactive scratchboard ghost on the home page raises its lantern toward the address field, swings it while you type, shrugs when nothing is found, and drifts away when you pick a building.

**The rule that overrides everything: no claim without a record.** A validator re-derives every number and date in a stop from that stop's own evidence, and drops any stop that says something the records don't. The app uses no LLM.

## How I built it

- **Kiro, spec first.** Before any code, Kiro produced the requirements (EARS format, which grew from R1 to R20 as I changed direction), a design and a task list in `.kiro/specs/`. Each task was implemented one at a time, then tested, ticked and logged.
- **Kiro steering.** `.kiro/steering/` holds five files that load every session:
  - `product.md`: the no-claim-without-a-record rule;
  - `tech.md`: the dataset IDs and field names, verified against the live API on day 1;
  - `structure.md`: the folder boundaries (data → rules → tour → UI);
  - `design.md`: my design corrections, each with its reason;
  - `session.md`: the working rules.
- **Kiro agent hooks.**
  - A `PostFileSave` hook runs the unit and property tests when the agent edits data, rule or tour code.
  - Another `PostFileSave` hook runs the golden-set check when a rule changes, so a rule can't quietly lose its evidence.
  - A `PreToolUse` hook blocks `git commit` if LICENSE is missing or `.kiro` is git-ignored.
- **MCP.** The hackathon-playbook MCP server was consulted at each phase. It moved the deploy to day 1, cut two datasets, set the feature freeze and timeboxed each feature.
- **Kiro skills.** `mobile-native` (safe areas, 16 px inputs instead of disabling zoom), `choreograph` (one entrance per container), `apple-design` (the card deck), `emil-design-eng` (hover only on hover-capable pointers), `prototype` (three colour directions behind a picker), `learn-taste` (turned design corrections into steering rules) and `anidoodle` (the ghost guide, reviewed by 3 rounds of fresh critic subagents).
- **Stack.** Next.js 16 App Router on Vercel, TypeScript (strict), Tailwind CSS 4, Vitest and fast-check. External calls run only on the server, and no API keys are needed.
- **Tests.** 223 unit and property tests. Among the properties:
  - every stop has at least one record with an ID and a source URL;
  - every number in stop text is derivable from that stop's facts;
  - inserting any unrelated number into any field makes a stop fail;
  - the engine never throws on junk records.

  A golden set of 4 real buildings and 1 apartment (14 stops) checks the evidence IDs per stop.

## Challenges I ran into

- **The datasets don't share a key.** 311 has BBL but no BIN; DOB has BIN but no BBL and stores dates as `MM/DD/YYYY` text. Each dataset is queried by its own key.
- **Real records broke the obvious regexes.** "PAINT METAL … HEAT RISER" is a paint order, not a heat problem. "FILE ANNUAL BEDBUG REPORT" is paperwork, and "POST A NOTICE OF CARBON MONOXIDE … REQUIREMENTS" is about a sign. Each is now excluded by a negative test that uses the real record ID.
- **Number words slip past a digit check.** Writing the property test showed that "three leaks" or "dozens of complaints" would pass a digit-only validator, so number words are banned too.
- **DOB complaint codes.** The label table had to come from the official DOB PDF, with no PDF tools and no new dependency. The text was extracted with Python's zlib and all 176 labels were checked twice.
- **Nobody can read 900 records in a hallway.** The demo building has 900 HPD violations, so the product became one card at a time with at most 2 taps on every path.

## Accomplishments I'm proud of

- Every sentence about a building traces to a record, and a property test proves the validator catches invented numbers.
- The broker comeback: one tap turns "that was fixed" into a specific, polite question backed by a linked record.
- It works without an LLM, largely without JavaScript (the tour renders as a plain list), and for the saved demo buildings it falls back to saved records if the city API is down.

## What I learned

- A spec plus steering files made the agent's work checkable. Most surprises came from real data, and each one became a test.
- "No claim without a record" is easy to state and hard to enforce. It needed a validator, property tests and a golden set together.
- Designing for a phone in a hallway meant cutting features rather than adding them.

## What's next for Ghost Tour

- The two datasets cut for time: HPD complaints and DOHMH rodent inspections.
- Optional AI rephrasing that must pass the same validator, falling back to the template text.
- Share a tour by link, and Spanish and Chinese versions.
- Other cities that publish housing records as open data. Chicago, for example, publishes building violations through the same kind of API (Socrata) that NYC uses. The rule check, the tour and the screens would stay the same; each city needs its own data files and its own word lists.

## Built with

`kiro` · `next.js` · `react` · `typescript` · `tailwindcss` · `vercel` · `vitest` · `fast-check` · `nyc-open-data` · `socrata` · `nyc-geosearch` · `canvas`

## Links

- Live: https://ghost-tour-rho.vercel.app
- Repo: https://github.com/sivaratrisrinivas/ghost-tour
- Video: https://www.youtube.com/watch?v=GOkFMkgc_Xs
- Blog (bonus prize): https://dev.to/sachinsrinivas_sivaratri_/how-i-built-ghost-tour-with-kiro-nyc-rental-viewings-backed-by-city-records-369k
