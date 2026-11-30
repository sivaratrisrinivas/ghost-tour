---
inclusion: always
---

# Tech

## Stack
- TypeScript (strict), Next.js App Router, one Vercel deploy (free tier).
- Server-side only calls to external APIs (route handlers and server components). No API keys in client code.
- Styling: Tailwind CSS (ships with create-next-app). No component library unless asked.
- Tests: Vitest + fast-check property tests. No live network calls in tests; tests use fixtures.
- Node 26 locally (nvm). Package manager: npm.
- Optional LLM polish is the last task and must be switchable off. The app must work fully with no LLM key.

## External APIs

### NYC GeoSearch (address → building)
- `GET https://geosearch.planninglabs.nyc/v2/search?text=<address>&size=5`
- Verified 2026-11-30. Each feature has `properties.label`, `properties.borough`, `properties.addendum.pad.bbl` (10-digit string) and `properties.addendum.pad.bin` (7-digit string).

### NYC Open Data (Socrata SODA)
- Base: `https://data.cityofnewyork.us/resource/<id>.json`, SoQL params (`$select`, `$where`, `$order`, `$limit`).
- No key needed. Optional `SOCRATA_APP_TOKEN` env var, sent as `X-App-Token` header.
- Dataset freshness: `https://data.cityofnewyork.us/api/views/<id>.json` → `rowsUpdatedAt` (Unix seconds).

### Confirmed dataset IDs
Verified on 2026-11-30 against `https://data.cityofnewyork.us/api/views/<id>.json` (name, owner and columns checked; sample queries run).

| Use | ID | Official name | Owner | Building key | ID field | Date field |
|---|---|---|---|---|---|---|
| HPD violations | `wvxf-dwi5` | Housing Maintenance Code Violations | HPD | `bbl` (text), `bin` (text) | `violationid` (number) | `inspectiondate` (calendar_date) |
| 311 requests | `erm2-nwe9` | 311 Service Requests from 2020 to Present | 311 | `bbl` (text). No BIN column. | `unique_key` (text) | `created_date` (calendar_date) |
| DOB complaints | `eabe-havv` | DOB Complaints Received | DOB | `bin` (text). No BBL column. | `complaint_number` (text) | `date_entered` (text, `MM/DD/YYYY`) |
| Not used (cut) | `ygpa-z7cr` | Housing Maintenance Code Complaints and Problems | HPD | bbl, bin | `problem_id` | `received_date` |
| Not used (cut) | `p937-wjvj` | Rodent Inspection | DOHMH | bbl, bin | `job_id` | `inspection_date` |

Fields we read:
- HPD: `violationid, bbl, bin, buildingid, class, novdescription, inspectiondate, violationstatus, currentstatus, apartment, story`
- 311: `unique_key, created_date, agency, complaint_type, descriptor, status, incident_address, bbl`. Filter `agency in ('HPD','DOHMH')`.
- DOB: `complaint_number, bin, date_entered, complaint_category, status, disposition_date`.

Observed 311 vocabulary (HPD/DOHMH, Oct–Nov 2026 sample): `HEAT/HOT WATER`, `UNSANITARY CONDITION` (`PESTS`, `MOLD`), `PAINT/PLASTER` (`CEILING`, `WALL`), `WATER LEAK` (`HEAVY FLOW`, `SLOW LEAK`, `DAMP SPOT`), `PLUMBING`, `ELECTRIC` (`OUTLET/SWITCH`, `WIRING`, `POWER OUTAGE`), `SAFETY` (`SMOKE DETECTOR`, `CARBON MONOXIDE DETECTOR`, `FIRE ESCAPE`), `GENERAL` (`COOKING GAS`), `Rodent` (`Rat Sighting`, `Signs of Rodents`, `Condition Attracting Rodents`).

DOB complaint category codes (e.g. `4B`, `5G`) are labeled from the official DOB table: `https://gis.nyc.gov/assets/buildings/pdf/complaint_category.pdf` (Rev. 09/21; the www.nyc.gov copy returns 403 to scripts). Only codes copied from that PDF go into `src/lib/data/dob-categories.ts`. Never label a code from memory.

### Evidence links
- Canonical per-record link (always verifiable): `https://data.cityofnewyork.us/resource/<id>.json?<idField>=<value>`.
- Dataset page link: `https://data.cityofnewyork.us/d/<id>`.

## Query window
- HPD: `inspectiondate >= now - 5 years OR violationstatus = 'Open'`.
- 311 and DOB: last 5 years.
- `$limit=2000` per dataset, newest first. If the limit is hit, say so in the UI.

## Data source modes
`DATA_SOURCE=live|fixtures` (default `live`). In live mode, if a Socrata/GeoSearch call fails and a golden fixture exists for that building, serve the fixture and label it "saved records from <date>".

## Testing approach
- Unit tests for each fetcher's normalizer, using saved responses.
- Property tests (fast-check) for the rule engine and validator:
  - every stop has ≥1 evidence record, each with an ID and a source URL;
  - every number and date in stop text appears in the stop's derived facts;
  - the engine never throws on empty, missing-field or odd records.
- Golden set: 3–5 real addresses with saved responses under `fixtures/golden/`. `npm run golden` compares each stop's evidence IDs against `fixtures/golden/expected.json` and reports any stop that lost its evidence.
- Commands: `npm test` (all), `npm run test:rules`, `npm run golden`, `npm run check:submission`.
