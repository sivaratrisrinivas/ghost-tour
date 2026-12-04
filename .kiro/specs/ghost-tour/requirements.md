# Requirements: Ghost Tour

EARS patterns used: Ubiquitous ("THE SYSTEM SHALL"), Event-driven ("WHEN … THE SYSTEM SHALL"), State-driven ("WHILE …"), Unwanted behaviour ("IF … THEN THE SYSTEM SHALL"), Optional feature ("WHERE …").

## R1. Address search and building confirmation
**User story:** As a renter about to view a flat, I want to type the address and confirm the right building, so that the tour is about the building I'm standing in.

1.1 WHEN the user submits an address of 3 or more characters, THE SYSTEM SHALL query NYC GeoSearch and show up to 5 candidate buildings, each with its label, borough, BBL and BIN.
1.2 WHEN the user selects a candidate, THE SYSTEM SHALL open the tour for that candidate's BBL and BIN.
1.3 IF GeoSearch returns no candidates, THEN THE SYSTEM SHALL say no NYC building matched and suggest including the borough or ZIP.
1.4 IF a candidate has no BBL or no BIN, THEN THE SYSTEM SHALL not offer it for selection.
1.5 IF GeoSearch is unreachable or errors, THEN THE SYSTEM SHALL show a plain error and offer the golden-set demo addresses.
1.6 THE SYSTEM SHALL call GeoSearch only from the server.

## R2. Fetch building records
**User story:** As a renter, I want the city's records for this building pulled automatically, so that I don't have to search three city websites.

2.1 WHEN a tour is requested for a BBL and BIN, THE SYSTEM SHALL fetch, in parallel, HPD violations (`wvxf-dwi5`) by BBL, 311 requests (`erm2-nwe9`) by BBL with agency HPD or DOHMH, and DOB complaints (`eabe-havv`) by BIN.
2.2 THE SYSTEM SHALL limit HPD violations to those inspected in the last 5 years or still open, and limit 311 and DOB records to the last 5 years.
2.3 THE SYSTEM SHALL normalize every fetched row into an evidence record with dataset, record ID, date, status, a verbatim summary from the record, and a source URL that resolves to that exact record.
2.4 IF a row has no record ID, THEN THE SYSTEM SHALL drop that row and never use it as evidence.
2.5 IF one dataset fails, THEN THE SYSTEM SHALL still build the tour from the other datasets and say which dataset could not be loaded.
2.6 IF a dataset returns the per-request row limit, THEN THE SYSTEM SHALL say that only the most recent records are shown.
2.7 WHERE `SOCRATA_APP_TOKEN` is set, THE SYSTEM SHALL send it as the `X-App-Token` header.
2.8 WHILE `DATA_SOURCE=fixtures`, THE SYSTEM SHALL read saved golden-set responses and make no network calls.
2.9 IF a live call fails and a golden fixture exists for that building, THEN THE SYSTEM SHALL serve the fixture and label it "saved records from <date>".

## R3. Rule engine (deterministic, no AI)
**User story:** As a renter, I want records turned into specific places to look and questions to ask, so that I can act during a 10-minute viewing.

3.1 THE SYSTEM SHALL turn evidence records into stops using only deterministic rules (keyword, complaint-type and code matching), with no AI involvement.
3.2 THE SYSTEM SHALL support these rules:
  - `leaks-mold`: leak, water damage, mold or plaster records → "Bathroom & ceilings" stop.
  - `heat-hot-water`: no-heat or no-hot-water records → "Radiators & hot water" stop.
  - `pests`: roaches, mice, rats, bedbugs or vermin records → "Kitchen sink & cabinets" stop.
  - `class-c-open`: open HPD Class C (immediately hazardous) violations → "Ask the broker" stop.
  - `electrical-fire-gas`: electrical, gas, smoke/CO detector or fire-safety records → "Smoke detector & outlets" stop.
3.3 WHEN a rule matches one or more records, THE SYSTEM SHALL create exactly one stop for that rule with area, what to look at, a question to ask, a severity, and the matched evidence.
3.4 WHEN a rule matches zero records, THE SYSTEM SHALL not create a stop for that rule.
3.5 THE SYSTEM SHALL state, for each stop, the record count, the most recent record's month and year, and the time window (for example "14 records, Mar 2022 – Jan 2026").
3.6 WHEN the `heat-hot-water` stop is created, THE SYSTEM SHALL also state how many of its records fall in heat season (October–May).
3.7 THE SYSTEM SHALL order stops by severity (high first), then by record count, then by rule order.
3.8 IF a record has missing, empty or malformed fields, THEN THE SYSTEM SHALL skip that record for the affected rule and never throw.
3.9 THE SYSTEM SHALL return the same stops for the same input records (pure function).

## R4. No claim without a record (validation)
**User story:** As a renter (and as the builder facing legal risk), I want every statement about a building to be provable, so that I can trust and repeat it.

4.1 THE SYSTEM SHALL reject any stop with zero evidence records.
4.2 THE SYSTEM SHALL reject any stop whose evidence records lack a record ID or a source URL on `data.cityofnewyork.us`.
4.3 THE SYSTEM SHALL reject any stop whose text contains a number or date that is not among the stop's derived facts (counts, open counts, month-year labels and years of its evidence dates).
4.4 IF a stop fails validation, THEN THE SYSTEM SHALL omit it from the tour and log the rule ID and reason on the server.
4.5 THE SYSTEM SHALL compute every number and date shown in a stop from that stop's evidence, never from constants in templates.
4.6 THE SYSTEM SHALL label the "basics" checklist as general advice that is not about this building.

## R5. Tour screen
**User story:** As a renter in a hallway with a phone, I want a short, ordered, readable script, so that I can follow it while the broker talks.

5.1 THE SYSTEM SHALL show stops as an ordered list labeled "Stop N of M".
5.2 THE SYSTEM SHALL show for each stop: area, severity, the facts line, "Look:" text and "Ask:" text.
5.3 WHEN the user taps "see records" under a stop, THE SYSTEM SHALL reveal that stop's evidence: dataset, record ID, date, status, verbatim summary and a link to the source record.
5.4 THE SYSTEM SHALL show a summary header with the address, BBL, BIN and record counts by dataset and by stop category.
5.5 THE SYSTEM SHALL show "records as of <date>" for each dataset, using the dataset's last-updated time.
5.6 THE SYSTEM SHALL show a note that old violations may still show as open even if they were fixed.
5.7 THE SYSTEM SHALL show a short disclaimer that this is public-record information and not legal advice.
5.8 WHEN no rule produces a stop, THE SYSTEM SHALL show "No ghosts on record. Still check these basics." followed by the general checklist.
5.9 THE SYSTEM SHALL be usable at 360 px width, with body text of at least 16 px and WCAG AA contrast on the dark theme.
5.10 WHILE records are loading, THE SYSTEM SHALL show a loading state.

## R6. Optional AI polish
**User story:** As a renter, I'd like friendlier wording, but never at the cost of accuracy.

6.1 WHERE an LLM API key is configured and AI polish is enabled, THE SYSTEM SHALL ask the LLM to rephrase each stop's "Look" and "Ask" text only.
6.2 THE SYSTEM SHALL validate AI text with the same rules as R4.3 and also reject AI text that adds any number, date, record ID or proper noun not present in the template text or facts.
6.3 IF AI text fails validation, times out (over 5 s) or errors, THEN THE SYSTEM SHALL use the template text for that stop.
6.4 WHERE no LLM API key is configured, THE SYSTEM SHALL use template text and work fully.
6.5 THE SYSTEM SHALL never send anything to the LLM beyond the template text and the stop's derived facts.

## R7. Costume
7.1 THE SYSTEM SHALL use a dark theme with subtle ghost and lantern/flashlight motifs that never reduce readability below R5.9.
7.2 WHERE the user prefers reduced motion, THE SYSTEM SHALL disable decorative animation.

## R8. Submission and Kiro artefacts
8.1 THE repository SHALL include an MIT LICENSE, a README, KIRO_USAGE.md, and the `.kiro` folder (specs, steering, hooks).
8.2 THE repository SHALL never list `.kiro` (or any path inside it) in `.gitignore`.
8.3 WHEN a `git commit` is attempted through the agent, THE submission-guard hook SHALL block it if LICENSE is missing or `.kiro` is git-ignored.
8.4 WHEN the agent saves a file under `src/lib/data`, `src/lib/rules` or `src/lib/tour`, THE test hook SHALL run unit and property tests.
8.5 WHEN the agent saves a file under `src/lib/rules`, THE golden hook SHALL run the golden-set check and report every stop that lost evidence.
8.6 THE deployed app SHALL work on a phone for at least 3 golden-set addresses.

## R9. "This flat" filter (optional, task 23)
**User story:** As a renter viewing a specific unit, I want the records filed against that unit pulled out first, so that I check the flat I might live in, not just the building.

9.1 THE SYSTEM SHALL keep the HPD `apartment` and `story` fields on each HPD evidence record, trimmed and otherwise verbatim, and omit them when empty.
9.2 THE SYSTEM SHALL offer an optional "Which flat are you viewing?" input on the tour screen that sets the `apt` query parameter and works without JavaScript.
9.3 WHEN `apt` is set and at least one HPD record's apartment equals it (case-insensitive, trimmed), THE SYSTEM SHALL show a "This flat" stop before all other stops, built only from those HPD records, labeled "HPD violations for this unit".
9.4 THE "This flat" stop SHALL have its own facts and template text and SHALL pass the same validation as every other stop (R4).
9.5 WHEN `apt` is set and no HPD record matches, THE SYSTEM SHALL show "No unit-level records. The building stops still apply." and SHALL never describe the unit as clean.
9.6 IF `apt` is longer than 12 characters or contains characters other than letters, digits, spaces, `-` and `/`, THEN THE SYSTEM SHALL ignore it.
9.7 THE golden set SHALL include apartment 154 at 2182 Barnes Ave as a unit-level case.

## R10. Ghost age (optional, task 24)
**User story:** As a renter, I want to see whether a problem keeps coming back and how long open violations have sat, so that I can tell a one-off from a pattern.

10.1 THE SYSTEM SHALL derive, for every stop, the date of its oldest open record (`oldestOpenDate`) and the heat seasons (October–May), among the 3 most recent as of the tour date, that contain at least one of its records (`winters`).
10.2 WHEN a stop has open records, THE SYSTEM SHALL add "Oldest still open: since <Mon YYYY>" to its facts line.
10.3 THE `heat-hot-water` stop SHALL state the winters pattern (how many recent winters had records, and which) instead of the heat-season record count.
10.4 THE SYSTEM SHALL show these dates as month-year or season years only, never as "N years" durations.
10.5 THE validator SHALL recompute `oldestOpenDate` and `winters` from the stop's evidence and reject a stop whose values differ (R4.5).

## R11. Broker comebacks (optional, task 25)
**User story:** As a renter, when the broker brushes off a record, I want a polite question I can read out, backed by the record, so that I don't have to argue from memory.

11.1 THE SYSTEM SHALL offer these broker lines: "That was fixed", "All old buildings have that", "We never had a heat problem", "It's just dust", "The landlord is great".
11.2 WHEN the user taps a broker line, THE SYSTEM SHALL reveal a polite reply in question form, built from templates and the facts and evidence of the stop that line refers to, with no AI.
11.3 THE SYSTEM SHALL pass every reply through `validateText` against that stop, and SHALL use no number words.
11.4 IF no stop has evidence for a broker line, or its reply fails validation, THEN THE SYSTEM SHALL show "No record either way, so just ask for proof."

## R12. Guided tour and checklist (task 26)
**User story:** As a renter in a hallway with a broker rushing me, I want the tour to walk me stop by stop and remember what I've checked, so that I don't lose my place.

12.1 WHILE JavaScript is running, THE SYSTEM SHALL show a sticky bar with "Stop N of M", "N/M cleared" and a "Next stop" button, padded clear of the phone's safe areas.
12.2 WHEN the user taps "Next stop", THE SYSTEM SHALL scroll to the next stop that is not cleared, after the current one, and make it the current stop.
12.3 WHEN the user taps "Done looking" on a stop, THE SYSTEM SHALL mark it cleared, collapse it to its title row, and update the cleared counter; WHEN the user taps "Reopen", THE SYSTEM SHALL undo that.
12.4 THE SYSTEM SHALL keep cleared stops in `sessionStorage` for the current tab only, keyed by building, and SHALL ignore stored IDs that are not stops on the current tour.
12.5 WHERE JavaScript is not available, THE SYSTEM SHALL render every stop as a plain, fully expanded list with no guided-tour controls.
12.6 WHEN the user submits the apartment input, THE SYSTEM SHALL update the tour without a full page reload, and a `?apt=` link SHALL still open the same tour directly.
12.7 THE SYSTEM SHALL keep form inputs at 16 px or larger so the phone does not zoom on focus, and SHALL never disable zoom.
12.8 THE SYSTEM SHALL give every button and tap-to-open control a tap target at least 44 px tall.

## R13. Card hierarchy and design tokens (task 27)
13.1 THE SYSTEM SHALL define severity colours, card radius and card spacing as theme tokens in `globals.css`, and stop cards, disclosures and links SHALL use shared `Card`, `Disclosure` and `TextLink` components.
13.2 THE SYSTEM SHALL make high-priority stop cards visibly dominant over medium and low ones (stronger edge, tint and title size), without relying on colour alone (the severity label stays).
13.3 THE SYSTEM SHALL show an inline SVG room icon per stop (bathroom, radiator, kitchen, outlet, alert), with no icon library.

## R14. Motion and data view (task 28)
14.1 THE SYSTEM SHALL animate only the card entrance, the current-stop flashlight glow, the "Done looking" checkmark and the lantern swing, and nothing SHALL block a tap while it moves.
14.2 WHERE the user prefers reduced motion, THE SYSTEM SHALL turn all of these animations off (R7.2).
14.3 THE SYSTEM SHALL show, per stop, a bar of open versus not-open records; every position SHALL come from `StopFacts` through a pure function in `lib/tour`, never computed in the UI. (The oldest-open marker was cut in task 29: the facts line already states it.)
14.4 WHILE the tour loads, THE SYSTEM SHALL show skeleton stop cards (R5.10).
14.5 WHEN no rule produces a stop, THE SYSTEM SHALL show an illustrated empty state with the R5.8 text.
14.6 WHEN the user has typed 3 or more characters and paused, THE SYSTEM SHALL suggest buildings from `/api/resolve`, discarding answers to older keystrokes.

## R15. Read-aloud and print (task 29)
15.1 WHERE the browser supports the Web Speech API, THE SYSTEM SHALL offer "Read this stop" on the open stop, and SHALL hide it where it is not supported. ("Read the tour" was cut in task 29: one stop at a time.)
15.2 THE SYSTEM SHALL read only the stop's area and its validated Look and Ask text, and a second tap SHALL stop reading.
15.3 WHEN the tour is printed, THE SYSTEM SHALL print only high-priority stops, on a light background, without the guided-tour and form controls, and SHALL say that only high-priority stops are printed.

## R16. Focus: one core thing per screen (task 29)
**User story:** As a renter with 10 minutes and a broker waiting, I want each screen to show one thing to do, so that I reach the script without reading around it.

16.1 THE home screen SHALL lead with the address search, and a renter SHALL reach a tour in at most 2 taps after typing (pick a suggestion), or 1 tap from the demo link.
16.2 THE home screen SHALL show the demo-building list only when the address lookup fails (R1.5); otherwise one demo link.
16.3 WHILE JavaScript is running, THE tour screen SHALL keep only the current stop open; other stops SHALL show their title row and open on tap; "Done looking" SHALL open the next stop that is not cleared.
16.4 THE SYSTEM SHALL NOT show the same fact twice on a card, and SHALL keep building identifiers (BBL, BIN, HPD Online) inside the "records checked" disclosure (R5.4).
16.5 THE tour screen SHALL NOT move focus or open the keyboard on load.

## R17. Card deck redesign (task 31, user-requested Dec 1)
**User story:** As a renter in a hallway, I want one card at a time that holds everything for that stop (where to look, what to ask, what to say back to the broker), so that I never scroll around the page looking for the next thing.

17.1 WHILE JavaScript is running, THE tour screen SHALL show exactly one stop card at a time, with a sticky bottom bar holding "Back", a primary "Done, next" button and a progress row of one segment per stop. (Supersedes R12.1–12.3 and R16.3: closed stops no longer render as title rows; a progress segment opens its stop.)
17.2 EACH stop card SHALL include the broker comebacks whose reply is built from that stop (R11), under "If the broker says…". Comebacks with no backing stop SHALL appear on the closing card.
17.3 WHEN every stop is cleared, or the user goes past the last stop, THE SYSTEM SHALL show a closing card with the cleared count, a row per stop that reopens it, the unattached comebacks and the disclaimer.
17.4 WHERE JavaScript is not available, THE SYSTEM SHALL render every stop card (each with its comebacks) and the closing content as one plain list.
17.5 Moving forward SHALL bring the next card in from the right and Back from the left; the motion SHALL use only transform and opacity, never block a tap, restart cleanly when tapped mid-motion, and be off under reduced motion.
17.6 THE visual system SHALL use the platform system font, a black canvas with raised surfaces, one lantern accent colour for the primary action, and severity named in text; every text colour pair SHALL meet WCAG AA (4.5:1).

## R18. Web and mobile layouts (task 32, user-requested Dec 1)
**User story:** As a renter preparing at a laptop the night before, or standing in the hallway with a phone, I want the same tour to fit the screen I'm on.

18.1 AT widths of 1024 px and up, THE tour screen SHALL use two columns: a sticky sidebar with the building header, records disclosure, flat field and a stop navigator (one row per stop, ticks for cleared, the current stop marked), and the card column (readable width, at most about 680 px) with Back and the primary action inline under the card.
18.2 BELOW 1024 px, THE tour screen SHALL keep the R17 phone layout (progress segments and the sticky bottom bar); the stop navigator and the segments SHALL never show at the same time.
18.3 WHERE the device has a fine pointer that can hover, THE SYSTEM SHALL show hover states on buttons, rows and links and a pointer cursor on enabled buttons; touch devices SHALL get no hover states.
18.4 WHILE JavaScript is running and focus is not in a text field, THE ← and → keys SHALL move to the previous and next card without marking anything cleared, and keyboard moves SHALL not animate.
18.5 THE home screen SHALL scale its headline and centre its content on wide screens, keeping one primary action.

## R19. Colour: the Proof direction (task 34, user-requested Dec 2)
**User story:** As a renter scanning a card in a hallway, I want the thing I'm meant to press to be the loudest element on the screen, so that I don't have to decide which of several bright things to tap.

19.1 WHILE the palette defines the accents, THE system SHALL use amber `accent` only for actions (the one primary button per screen, the keyboard focus ring and the cleared tick) and teal `proof` only for links that lead to a city record (record links, dataset links, a stop's scope line); bullets, back links, secondary buttons, "Read this stop" and progress segments SHALL use neutral ink. (Supersedes the "one lantern accent" clause of R17.6: there are now two accents with disjoint jobs; R17.6's system-font, canvas, severity-in-text and contrast clauses still hold.)
19.2 THE lantern light SHALL be identical at every severity, and severity SHALL be carried by the eyebrow, the card edge and the open bar rather than by a full-card colour wash.
19.3 WHEN a severity colour and `accent`, or the two accents, are placed where they could be confused, THE system SHALL keep them at least 1.3:1 apart in luminance; `proof` SHALL be at least 50 (sRGB distance) from each neutral it sits beside.
19.4 EVERY text colour pair in `@theme` SHALL meet WCAG AA (4.5:1), including black on `accent`, and `tests/design-rules.test.ts` SHALL assert this by re-deriving the tokens rather than hard-coding expected values.
19.5 WITHIN a stop card, a rule SHALL separate the Look/Ask instruction from its supporting material (read-aloud, comebacks, records), so none of them reads as part of the Ask line.

## R20. Find the building from my location (task 35, user-requested Dec 3)
**User story:** As a renter standing outside the building, I want to find it from where I am, so that I don't have to remember or type the address.

20.1 THE home screen SHALL offer "Use my location" as a secondary control under the address field; the address search SHALL stay the primary action.
20.2 THE SYSTEM SHALL ask for the device location only WHEN the user taps "Use my location", never on load.
20.3 WHEN a location is found, THE SYSTEM SHALL list up to 5 nearest NYC buildings within 250 m (label and distance, nearest first) as the same suggestions typing produces; it SHALL NOT open a tour without the user picking a building, because GPS can be tens of metres off.
20.4 THE location SHALL go only to the server's lookup route and on to NYC GeoSearch; it SHALL NOT be stored, logged or put in a URL the user can share. The server SHALL reject coordinates outside the NYC area.
20.5 IF location is denied, unavailable, times out, or finds no NYC building, THEN THE SYSTEM SHALL say so in one plain sentence and keep the address field ready; where the browser has no geolocation, the control SHALL not render.
