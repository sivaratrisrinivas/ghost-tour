# Building Ghost Tour with Kiro: specs, steering, hooks and MCP

_Blog draft for Kiroween 2026. The step-by-step log is in [KIRO_USAGE.md](../KIRO_USAGE.md)._

Ghost Tour turns a New York building's public records into a script for a 10-minute flat viewing: where to look, what to ask, and the city record behind every line. It has one rule that overrides everything else: **no claim without a record**. If the app says "391 leak or mold records, 187 still open", each of those numbers must come from records the renter can open.

That rule shaped how I used Kiro. An app that makes claims about someone's future home can't rely on "the agent probably got it right". Every piece of Kiro I used was there to make the agent's work checkable.

## Spec first

Before any code, Kiro wrote three files in `.kiro/specs/ghost-tour/`:

- **requirements.md**: EARS-style acceptance criteria. R4, "No claim without a record", says every number and date in stop text must be derivable from that stop's evidence, and a stop with zero evidence is never shown.
- **design.md**: the data model (`EvidenceRecord`, `Stop`, `StopFacts`), the matcher table for each rule, the error table, and later the tap paths for every screen.
- **tasks.md**: one task at a time, each with a timebox. After each task: run the tests, tick the box, add one line to KIRO_USAGE.md, commit.

The acceptance criteria became test names directly, for example "drops candidates without BBL or BIN (R1.4)". When I changed direction mid-hackathon, the change went into the spec before the code. "One core thing per screen" became R16, the card deck R17, the desktop layout R18 and the colour pass R19. Writing R16 showed that two earlier requirements (R14.3 and R15.1) had to change too, so the spec was updated instead of being quietly broken.

The spec grew from 8 requirements to 18 over four days. It stayed useful because each new requirement was written down before it was built.

## Steering: what every session knows

Five files in `.kiro/steering/` load into every session:

- **product.md**: the user, the problem and the no-claim rule, including "AI may only rephrase template text, and its output passes the same validator".
- **tech.md**: the stack, plus a table of dataset IDs, key columns and date formats **verified against the live API on day 1**. That table caught the trap that shaped the data layer: 311 has a BBL column but no BIN, and DOB complaints has BIN but no BBL and stores dates as `MM/DD/YYYY` text. Because the table was there, no later task guessed a column name.
- **structure.md**: the boundaries. `lib/data` returns normalized records and never writes sentences; `lib/rules` and `lib/tour` are pure; the UI never computes a count or a date. Every number on screen goes through code that can be tested.
- **design.md**: written by the `learn-taste` skill from my design corrections, each rule with its reason and my own words. Examples: "every core path takes at most 2 taps after typing" and "never disable zoom". Two of these rules became checks, a zoom test and an eslint ban on icon libraries.
- **session.md**: working rules, such as stopping at about 150k tokens of context and handing off with a fixed prompt.

Steering kept multi-session work consistent. Each session started by reading the steering, the spec and the log, so no session had to re-learn the stack or re-guess a dataset key.

## Hooks: checks that run without asking

Three hook files in `.kiro/hooks/`, in the v1 JSON format:

- **test-on-save** (`PostFileSave` on `src/lib/(data|rules|tour)/*.ts`) runs `npm test`.
- **golden-on-rule-change** (`PostFileSave` on `src/lib/rules/*.ts`) runs `npm run golden`. It builds the tour for 5 real buildings and checks that each stop still has its expected evidence IDs. To prove it worked, the agent removed `PLASTER` from the leak matcher. The check reported 141 lost evidence records across 3 buildings and exited 1, then passed again after the revert.
- **submission-guard** (`PreToolUse` on shell) blocks `git commit` if LICENSE is missing or `.kiro` is git-ignored. It fired on its own first test: the test command contained the text "git commit" before LICENSE existed, so it blocked the command before it ran.

What surprised me: the `PostFileSave` hook's output went to the user, not into the agent's context, so the agent still ran tests by hand to be sure. The `introspect` subagent confirmed this behaviour from the Kiro docs, and that answer also set the hook schema (the older `.kiro.hook` format turned out to be legacy).

## MCP: a second opinion on scope

The hackathon-playbook MCP server (`get_checklist`, `search_playbook`, `get_page`) was consulted at the start of each phase. It changed real decisions:

- "Deploy in hour one" moved the Vercel deploy from day 3 to day 1.
- "One core flow end to end" put an ugly working tour ahead of the last three rules.
- It cut two optional datasets (HPD complaints, DOHMH rodents) and set a feature freeze at the end of day 3.
- "One demo moment that shows the idea" made the broker comeback the demo beat.
- "Timebox every feature" kept the DOB task within 90 minutes and the "This flat" filter within its 2-hour budget (it took about 1 hour).

## Skills for the craft work

The UI and motion work used Kiro skills, each loaded before its task:

- `mobile-native`: safe-area padding, 16 px inputs instead of disabling zoom, 44 px tap targets.
- `choreograph`: one entrance per container, no uniform stagger.
- `apple-design`: the one-card-at-a-time deck.
- `emil-design-eng`: hover only on hover-capable pointers, and no animation on keyboard moves.
- `anidoodle`: the scratchboard ghost on the home page. It followed a strict loop: a brief, one look still I approved, then the interactive build, reviewed by three rounds of fresh critic subagents that had never seen it being built. Round 1 found that the idle loop read as a still image. Round 2 found the exit clipped at the canvas edge and a head that read as a mop. Round 3 said "ship with fixes".

## Vibe vs spec

I used both, for different things.

- **Spec-driven** for everything that makes a claim: the data layer, the rule engine, the validator, the tour. Here the property tests did the real work. A fast-check property inserts any unrelated number into any field of a stop and checks that the validator rejects it. Writing that property showed that number words ("three leaks", "dozens of complaints") would slip past a digit-only check, so they are banned too.
- **Conversation-driven** for the look and feel. I said things like "one core thing on one screen", "treat it as a combination of mobile and web apps" and "where is the motion design?". Even here, each request was turned into a requirement and tap paths in the spec before the code. My corrections were then saved as steering rules, so the next session didn't repeat the mistake.

What I'd keep: verify the external APIs on day 1 and write the results into steering; write the rule that matters most as a validator plus property tests before writing any feature; and log one line per step. That log made the write-up you're reading much faster to produce.

## By the numbers

- 18 requirements and 30 tasks done; the optional AI polish task was not built.
- 214 unit and property tests, and a golden set of 5 real buildings with 14 stops.
- 3 datasets from 3 agencies plus GeoSearch, joined per building; 5 rules; 0 LLM calls.
- Live: https://ghost-tour-rho.vercel.app · Code: https://github.com/sivaratrisrinivas/ghost-tour
