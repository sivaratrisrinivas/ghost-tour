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
