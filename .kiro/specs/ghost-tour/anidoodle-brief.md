# anidoodle brief: the ghost guide (task 33)

User's words (2026-12-01): "make the site look incredible by adding motion design & interactive design. make sure the design is expandable to be a mobile & web app." "okay go ahead, never compromise on the quality." Picked the recommended option 1.

| Field | Decision | Whose |
|---|---|---|
| Kind | Interactive web piece (`references/workflows/interactive.md`) placed as site art (`site-art.md`), not a video | user (option 1) |
| Medium | Drawn 2D canvas, no three.js in the app | agent: app has no 3D; keeps the stack (tech.md) |
| Style | Scratchboard (`scratchboard`): white clay scraped out of black ink; the lantern flame is the only warm colour (`#ffb340`) | agent: the app is black `#000`, so the art becomes the page instead of a picture on it |
| Character | One new ghost, holding a lantern, built once (`character-consistency.md`) and reused in every state | agent |
| Shapes | Home hero: `heroStack` on phone (art above the headline), `heroSide` at ≥1024 px (art right of the headline). Small poses (~120 px) for the tour closing card and empty state | agent |
| Sound | Silent | agent: phone in a hallway; skill default for UI pieces |
| Narration | None | agent |
| Idea (one sentence) | A ghost holds up a lantern to show you what the walls hide | agent, backs the headline "What the walls won't tell you." |

## States (input → pose), home
- idle: slow float, lantern flame flickers; something moves every second (no dead air)
- pointer / finger anywhere: eyes follow first, head a beat later (critically damped springs)
- search focused: leans toward the field, lantern raised toward it
- suggestions loading: lantern swings gently
- suggestion picked: lantern swing + ghost drifts up and out as the tour loads
- lookup failed: small shrug
Tour: closing card "That's the tour." = cheer pose; empty state = lantern up, searching, nothing found.

## Rules that bind (steering design.md, product.md)
- Never blocks a tap; canvas is `aria-hidden`, `pointer-events: none`; the search stays the primary action and the most prominent thing.
- Off under `prefers-reduced-motion`: one still frame, no movement.
- Only the art moves on home (one lead); no other idle loops on the same screen (the demo-link lantern swing goes).
- Works without JavaScript: a static still (PNG/SVG) rendered from frame 0 as the fallback.
- Phone and desktop: same piece, two placements; pointer on desktop, touch + focus on phone; DPR-aware.
- Page weight: art code lazy-loaded after first paint; budget ≤ 60 KB gzipped JS for the piece.
- Contract (skill law 5): pure `(tick, env, input)`, `rng(seed)`, no clock, no `ctx.filter`; `replay.mjs` and `gate.mjs` pass before it ships.

## Gates
1. One look still of the hardest frame (ghost raising the lantern at the search field), detail pass on crops, written critique → ✋ user approval.
2. Build all states, run gate + replay, phone + desktop screenshots → fresh critic subagent review (≤ 3 rounds) → ✋ final approval.

## Setup (approved "go ahead", 2026-12-01)
Scratch project `~/art` via `scaffold.mjs`, `npm install` (esbuild, three, playwright-core) + `npx playwright-core install chromium`. Headless Chromium here needs `LD_LIBRARY_PATH=/tmp/gt-libs/root/usr/lib/x86_64-linux-gnu` (libnspr4/libnss3 unpacked from apt .debs; re-fetch with `apt-get download libnspr4 libnss3` + `dpkg-deb -x` if /tmp was cleared). No sound pack download.
