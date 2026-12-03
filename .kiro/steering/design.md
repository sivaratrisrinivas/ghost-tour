---
inclusion: always
---

# Design rules (from the user's corrections)

Read before building or changing UI. Project rules; each has its reason and source.

## Surfaces & layout

- **Each screen has one primary action, and it is the most prominent thing on it.** Everything else is secondary (outlined button or text link), folded into a `Disclosure`, or shown only when needed (e.g. the demo-building list appears only when the address lookup fails).
  Why: the renter has about 10 minutes, a rushing broker and a phone in a hallway (product.md).
  <!-- 2026-12-01: "i want the user to focus on one core thing on one screen, strip everything unnecessary" -->
- **A fact appears once per card.** Charts are decorative (`aria-hidden`) and carry no text that repeats the facts line.
  Why (inferred): a repeated number reads as a second fact and costs attention.
  <!-- 2026-12-01: "no unnecessary stuff on the screen"; data-view caption and oldest-open timeline cut -->
- **Icons are inline SVG in `src/components/Icon.tsx`. Never add an icon library.** Enforced by eslint `no-restricted-imports`.
  <!-- 2026-12-01: "No icon library." -->

- **Design for phone and desktop together, not a phone app on a big screen.** Below 1024 px: one column, sticky bottom bar. From 1024 px: a sticky sidebar (building, apt, stop navigator) beside a card column of at most 680 px, controls inline under the card. Hover states only on hover-capable pointers.
  Why: renters also prepare on a laptop the night before; a stretched phone layout wastes the screen.
  <!-- 2026-12-01: "you are treating this as mobile app, treat it as a combination of mobile & web apps" -->

## Colour

- **Two accents, two jobs: `accent` (amber) is for actions only — the one primary button per screen, the focus ring and the cleared tick. `proof` (teal) means "this leads to a city record" — links to records, dataset links, record counts and a stop's scope line.** Nothing else gets a colour: bullets, back links, secondary buttons, "Read this stop" and progress segments are neutral ink.
  Why: amber was on every link and bullet, so the accent meant nothing and "Done, next" could not dominate the screen. The product's rule is "no claim without a record", so making proof a colour is the one thing worth spending a hue on.
  <!-- 2026-12-02: "current color pattern is looking like shit" → Proof direction chosen from a 3-variant picker at /prototypes/palette -->
- **No full-card colour wash.** The lantern light stays faint and identical for every severity; severity reads from the eyebrow, the card's top edge and the open bar instead.
  Why: at 14% the red radial painted the whole card pink and it stopped reading as a raised surface.
  <!-- 2026-12-02: Proof direction, design.md §22 -->
- **Severity colours are muted and kept away from `accent`** (`sev-medium` is ≥1.3:1 from `accent`), so a "Medium priority" eyebrow never reads as the button.
  Why: `#ffd60a` sat 1.06:1 from the old amber — two of the three severities were effectively invisible or confusable.
  <!-- 2026-12-02: contrast measured, not guessed; every text pair is checked in `tests/design-rules.test.ts` -->

## Interaction

- **Every core path takes at most 2 taps after typing; new UI never adds a tap to one.** Write the tap path in `.kiro/specs/ghost-tour/design.md` before building. Current paths: home → suggestion → tour; demo link → tour; Done, next → next card; open card → broker line → reply; open card → See the records → record; progress segment → that stop.
  Why: the user's rule, same hallway situation.
  <!-- 2026-12-01: "user must be able to get to his core objective in less than 3 clicks" -->
- **With JavaScript, the tour shows one stop card at a time, with that stop's broker comebacks inside it; without it, every card is a plain open list.**
  Why (inferred): one open stop matches walking through one room at a time.
  <!-- 2026-12-01: "make the screens as intuitive as possible"; then "combine stop & what to say as a single card, one card after another" -->
- **A screen never moves focus or opens the keyboard on load.**
  Why (inferred): on Android the apt autofocus opened the keyboard over the tour. Supersedes the task 26 autofocus request.
  <!-- 2026-12-01: autofocus removed in the focus pass -->
- **Never disable zoom (`userScalable`, `maximumScale`); inputs are ≥ 16 px instead.** Enforced by `tests/design-rules.test.ts`.
  <!-- 2026-12-01: "no zoom on focus, never disable zoom" -->

- **Every visual deliverable (UI change, art, animation) comes with a local URL the user can open, plus what to try there.** Screenshots are extra, never the only way to see it.
  Why (inferred): the user wants to judge it on their own screen, not through the agent's headless screenshots.
  <!-- 2026-12-02: "let me check it out locally, give me the url to open" -->

## Motion

- **One entrance per container (never a parent entrance plus a child stagger), no uniform stagger, nothing blocks a tap mid-animation, every sequence survives interruption, all off under `prefers-reduced-motion`.** Cast lead/support roles before any timing. Animate only `transform` and `opacity`; never `pointer-events: none` during motion.
  <!-- 2026-12-01: task 28 brief -->
- **For motion or interactive work, the user reviews a moving, interactive preview they can open, shown in the same turn as any look stills.** Stills never stand in for the motion.
  Why (inferred): the user asked for motion, so they judge the motion; a still answers a question they didn't ask and delays the one they did.
  <!-- 2026-12-02: "they look good but where is motion design & animations ?" -->

## Video

- **Product videos show the real app at about 88 % of the frame height, in one world with one camera that pushes in on every tap. The first frame is the thumbnail. No terminal or jargon on screen, each fact appears once, words get their own column (never over the UI), captions ship as a `.srt` file, and the film runs 60–90 s.**
  Why: the user's list of what made v1 "shitty".
  <!-- 2026-12-02: v1 rejected: "plays like slides", "phone too small to read", "facts appear twice", "captions sit over the UI", "first frame is a terminal", "green accent", "runs 1:48" -->
- **Spoken scripts (voice-over, pitch) are first person with contractions, and each beat joins the next with "but" or "so", never "and then". Every number spoken is on screen when it is said.**
  Why: the user's words; the number rule is from the user's task brief.
  <!-- 2026-12-03: "scripts must sound human, built on a but/therefore chain" -->
- **Ghost Tour films use the A24 trailer treatment: letterbox, a muted, warm, grainy grade, tracked capitals that fade in and out, intertitles on black, and a black title card at the end. Amber `#ffb340` stays the only accent. This supersedes the earlier "clean register" brief.**
  Why (inferred, awaiting confirmation): it suits a haunted product and stands out among screen-recording demos.
  <!-- 2026-12-03: "i want the entire demo video to look like a A24 film production movie trailer" -->
- **Voice-over is the user's own voice, recorded in one take on a phone. The script gives each beat as a paragraph with a time limit and 2 s pauses between paragraphs; the agent splits the take at the pauses. No synthetic voices.**
  Why (inferred, awaiting confirmation): the user's own voice sounds better and is more honest, and one take is easiest on a phone.
  <!-- 2026-12-03: "i will record it with my voice in one go on my smarphone" -->
