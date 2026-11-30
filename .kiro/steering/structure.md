---
inclusion: always
---

# Structure

```
ghost-tour/
├─ .kiro/
│  ├─ specs/ghost-tour/        requirements.md, design.md, tasks.md
│  ├─ steering/                product.md, tech.md, structure.md
│  └─ hooks/                   *.json (Kiro v1 hook format)
├─ src/
│  ├─ app/                     Next.js App Router
│  │  ├─ page.tsx              address search + building confirm
│  │  ├─ tour/page.tsx         tour screen (server component)
│  │  └─ api/resolve/route.ts  GeoSearch proxy
│  ├─ components/              UI pieces (StopCard, EvidenceList, SummaryHeader, ...)
│  └─ lib/
│     ├─ data/                 external data layer: one file per source
│     │  ├─ geosearch.ts
│     │  ├─ socrata.ts         shared SODA client
│     │  ├─ hpd-violations.ts
│     │  ├─ nyc311.ts
│     │  ├─ dob-complaints.ts
│     │  ├─ dob-categories.ts  code → label table copied from the DOB PDF
│     │  └─ source.ts          live / fixture switch
│     ├─ rules/                deterministic rule engine
│     │  ├─ rules.ts           rule definitions (matchers + templates)
│     │  └─ engine.ts          records → stops
│     ├─ tour/                 evidence model, facts, validation, tour assembly
│     │  ├─ types.ts
│     │  ├─ facts.ts
│     │  ├─ validate.ts        "no claim without a record"
│     │  └─ build-tour.ts
│     └─ ai/                   optional rephrase (last task)
├─ tests/                      *.test.ts and *.property.test.ts, mirrors src/lib
├─ fixtures/golden/<slug>/     saved API responses + expected.json
├─ scripts/                    record-fixtures.ts, golden-check.ts, check-submission.sh
├─ KIRO_USAGE.md               running log of how Kiro was used
├─ LICENSE                     MIT
└─ README.md
```

## Naming
- Files: kebab-case. React components: PascalCase files in `src/components/`.
- Types: PascalCase (`EvidenceRecord`, `Stop`, `Tour`). Functions: camelCase.
- Rule IDs: kebab-case strings (`leaks-mold`, `heat-hot-water`, `pests`, `class-c-open`, `electrical-fire-gas`).
- Tests: `tests/<area>/<file>.test.ts`; property tests end in `.property.test.ts`.

## Boundaries
- `lib/data` knows about APIs and returns normalized `EvidenceRecord[]`. It never builds user-facing sentences.
- `lib/rules` and `lib/tour` are pure functions with no I/O, so they are easy to property-test.
- UI renders `Tour` objects. It never computes counts or dates itself.
