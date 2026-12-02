# Ghost Tour demo video: shot-by-shot script (handoff)

This file is self-contained. An agent or person who has never seen the project should be able to produce the video from it alone.

## The brief

- **Product:** Ghost Tour, https://ghost-tour-rho.vercel.app. Before you view a rental flat in NYC, it turns the building's public records into a 10-minute walkthrough script: where to look and what to ask, with every line linked to the city record behind it.
- **Audience:** hackathon judges (Kiroween 2026, Frankenstein track) watching on Devpost/YouTube.
- **Length:** target 2:15, hard limit under 3:00. The problem takes at most 15 s, the product is on screen by 0:20, and the Kiro segment runs about 45 s.
- **Output:** one MP4, 1920x1080, 30 fps, H.264, with burned-in captions (also deliver an `.srt`). Upload to YouTube as Unlisted or Public, and return the link.
- **Sound:** voice-over (VO) only, or VO over a quiet track that is licensed for this use or royalty-free with a credit. No copyrighted music.
- **Tone:** plain, friendly and calm. "Haunted but clean": dark UI, an amber lantern accent. No jump scares, no stock horror sounds.
- **Voice:** one narrator, about 150 words a minute. The full VO below is about 320 words. If a synthetic voice is used, say so in the YouTube description.

## Hard rules

1. **Never say or show a number that isn't on screen at that moment.** The app's core promise is "no claim without a record". The numbers in this script were read off the live site on Dec 2, 2026. Before recording, open each screen and check them. If any differ, change the VO and captions to match the screen.
2. **Record the live site**, not localhost. Localhost in fixtures mode shows a "Showing saved records" banner, which would look like a fallback.
3. **Warm the cache first.** The first tour load after a cold start can take about 8 s. Before recording, open the demo tour URL below twice and wait for it to load fully.
4. Don't show the browser's address bar contents, bookmarks or notifications. Use a clean browser profile.
5. Do not edit the app or the repo. If something on screen is broken, stop and report it instead of working around it.

## URLs and on-screen text

| What | Value |
|---|---|
| Home | https://ghost-tour-rho.vercel.app/ |
| Demo tour (apt 154) | https://ghost-tour-rho.vercel.app/tour?bbl=2043220025&bin=2049433&label=2182+BARNES+AVENUE%2C+Bronx&apt=154 |
| Address to type | `2182 Barnes` → pick the suggestion **"2182 BARNES AVENUE, Bronx"** (the first one) |
| Apartment to type | `154`, then tap **Show** |
| Repo | https://github.com/sivaratrisrinivas/ghost-tour |
| Requirements spec | https://github.com/sivaratrisrinivas/ghost-tour/blob/main/.kiro/specs/ghost-tour/requirements.md (scroll to "R4. No claim without a record") |
| Product steering | https://github.com/sivaratrisrinivas/ghost-tour/blob/main/.kiro/steering/product.md (section "The rule that overrides everything") |
| Validator | https://github.com/sivaratrisrinivas/ghost-tour/blob/main/src/lib/tour/validate.ts |
| Hooks | https://github.com/sivaratrisrinivas/ghost-tour/tree/main/.kiro/hooks |
| Kiro log | https://github.com/sivaratrisrinivas/ghost-tour/blob/main/KIRO_USAGE.md |
| NYC dataset page (HPD violations) | https://data.cityofnewyork.us/d/wvxf-dwi5 |

Numbers on the demo tour (live, checked Dec 2, 2026), in stop order:

| Stop | Facts line | Key line |
|---|---|---|
| 1 This flat (apt 154) | 149 records, Jul 1996 – Oct 2026 (137 still open) | Ask: "The city has 149 HPD violations on file for this unit … lists 137 as still open." |
| 2 Bathroom & ceilings | 391 records (187 still open), oldest open since Jul 1996 | Broker: "That was fixed" → "Thanks. The city still lists 187 leak or mold records as open, the oldest since Jul 1996. Could you show me the repair paperwork or the HPD dismissal for those?" |
| 3 Ask the broker | 172 immediately hazardous violations still open | |
| 4 Smoke detector & outlets | 171 records (81 still open) | |
| 5 Kitchen sink & cabinets | 123 records (39 still open) | |
| 6 Radiators & hot water | 63 records, spread over 3 recent winters | |

Buttons and labels as they appear: the address field (placeholder "1530 Grand Concourse, Bronx", id `#address`), **Try the demo tour**, **Apt** field + **Show**, **Done, next** (the last stop says **Done, finish**), **Read this stop**, **See the records (N)**, **View city record**, **If the broker says**, then the quoted lines *"That was fixed"*, *"All old buildings have that"*, and so on. The closing card says **That's the tour.** and **6 of 6 stops cleared.**, with a cheering ghost.

## Capture setup

- **Phone shots:** Chrome device emulation (or Playwright) at **390x844 CSS px, DPR 3**, touch on, with `prefers-reduced-motion` **off** (the ghost must move). Show it as a phone-shaped frame centred on a black 1920x1080 canvas, about 900 px tall. No device bezel art is needed; a rounded-corner mask is enough.
- **Desktop shots:** 1440x900 viewport, scaled to fill 1920x1080 (crop the bottom if needed).
- **Code and GitHub shots:** browser at 1440x900, dark GitHub theme, zoom 125 % so text is readable at 1080p.
- **Cursor and taps:** on phone shots, show a soft circular tap indicator (about 44 px, white at 30 % opacity). On desktop, a normal cursor.
- **Pacing:** keep every on-screen action slow enough to read. Hold each important line for at least 2 s after the VO reaches it.
- **Captions:** bottom-centre, white on a 60 % black box, at most 2 lines, matching the VO word for word.

## Shot list

Times are targets; let the VO set the final cut. "VO" is spoken; "CAP" is an extra on-screen title on top of the captions.

### Act 1: the problem (0:00–0:15)

**S1 · 0:00–0:06 · Phone · Home, idle**
- Open the home page. Let the scratchboard ghost float with its lantern for about 3 s. Don't touch anything.
- VO: "You've got ten minutes to see a flat in New York, and a broker who wants you to decide today."
- CAP (top, 0:01–0:05): **Ghost Tour**

**S2 · 0:06–0:15 · Desktop · NYC Open Data**
- Show the HPD violations dataset page (https://data.cityofnewyork.us/d/wvxf-dwi5) and slowly scroll its table for about 4 s.
- VO: "The building's history is public: every leak, no-heat complaint and hazardous violation. But it sits in city datasets nobody opens in a hallway."

### Act 2: the product (0:15–1:30)

**S3 · 0:15–0:26 · Phone · Search**
- Back on the home page, tap the address field. The ghost raises its lantern toward it; hold 1 s so this is visible.
- Type `2182 Barnes` at about 4 characters a second. The ghost's lantern swings while you type.
- Suggestions appear. Tap **2182 BARNES AVENUE, Bronx**. The ghost lifts and fades out as the tour loads.
- VO: "Ghost Tour turns those records into a script for the viewing. Type the address…"

**S4 · 0:26–0:40 · Phone · Stop 1, This flat**
- On the tour page, tap the **Apt** field, type `154`, and tap **Show**.
- The first card appears: **This flat**, "HPD violations for this unit · Apt 154", "149 records … (137 still open)". Hold on the facts line, then the **Look** and **Ask** lines.
- VO: "…and, if you know it, the apartment. Each stop is one card: what to look at with your own eyes, and what to ask. This unit alone has 149 violations on file, 137 still open."

**S5 · 0:40–0:52 · Phone · The proof**
- Tap **See the records (149)**. The list of records opens. Scroll slowly past two or three records.
- Tap **View city record** on the first record. The city's own JSON record opens in a new tab. Hold 2 s, then go back to the tour tab.
- VO: "Every number links to the city's own record. Nothing is said that a record doesn't back up."

**S6 · 0:52–1:12 · Phone · The broker moment (the key beat; don't rush it)**
- Tap **Done, next**. The **Bathroom & ceilings** card slides in. Hold briefly on its Look line ("Look up at the bathroom and kitchen ceilings…").
- Scroll down to **If the broker says**. Pause 1 s on the line *"That was fixed"*, then tap it.
- The reply opens: "Thanks. The city still lists 187 leak or mold records as open, the oldest since Jul 1996. Could you show me the repair paperwork or the HPD dismissal for those?" with "Show them: HPD violations #…". Hold for 4 s so the whole reply can be read.
- VO: "And when the broker says 'that was fixed'… you have a polite answer, built from the records: one hundred eighty-seven leak or mold records still open, the oldest since 1996. Can I see the paperwork?"

**S7 · 1:12–1:22 · Phone · Through the tour**
- Tap **Done, next** four times, about 1.5 s apart, so the cards for Ask the broker, Smoke detector & outlets, Kitchen sink & cabinets and Radiators & hot water flash past. The progress segments fill.
- On the last card, tap **Done, finish**. The closing card shows **That's the tour.**, **6 of 6 stops cleared.** and the cheering ghost. Hold 2 s.
- VO: "Six stops, room by room, built for one hand and a rushing broker."

**S8 · 1:22–1:30 · Desktop · The night before**
- Open the demo tour URL at 1440x900. Show the sidebar (building, Apt 154, the six numbered stops) beside the card. Press the → key twice to move between stops.
- VO: "On a laptop the night before, the same tour gets a sidebar and keyboard controls."

### Act 3: how it was built with Kiro (1:30–2:15)

**S9 · 1:30–1:42 · Desktop · The spec**
- Show `requirements.md` on GitHub, scrolled to **R4. No claim without a record**. Slowly highlight (or zoom on) the first two numbered rules.
- VO: "I built it with Kiro, spec first: eighteen requirements, a design and a task list, written before the code."

**S10 · 1:42–1:54 · Desktop · Steering and the validator**
- Show `.kiro/steering/product.md`, section "The rule that overrides everything: no claim without a record", for about 4 s.
- Cut to `src/lib/tour/validate.ts` and scroll slowly through the top of the file for about 5 s.
- VO: "Steering files keep that rule in front of the agent every session. The validator re-derives every number and date from the records, and drops any stop that says more than its evidence."

**S11 · 1:54–2:06 · Desktop · Hooks and tests**
- Show the `.kiro/hooks` folder on GitHub, then open `golden-on-rule-change.json` for about 3 s.
- Then show a terminal (dark theme, large font) in a clone of the repo running `npm test`, and cut to its last lines: "Test Files 22 passed (22)" and "Tests 209 passed (209)". Then run `npm run golden` and show "golden: OK, 14 stops across 5 buildings kept all their evidence."
  - Setup for this shot: `git clone https://github.com/sivaratrisrinivas/ghost-tour && cd ghost-tour && npm install`. If the counts differ, show and say what the terminal prints.
- VO: "Hooks re-run the tests and a golden set of real buildings whenever the agent touches a rule, so a rule change can't quietly lose its evidence."

**S12 · 2:06–2:15 · Desktop · The log, then the close**
- Scroll `KIRO_USAGE.md` on GitHub quickly for about 3 s: one line per step, including MCP and skills.
- Cut to a black end card, centred: the scratchboard ghost (a still frame from the home page is fine), **Ghost Tour**, and below it `ghost-tour-rho.vercel.app`. Hold 4 s.
- VO: "Every step is logged, from the hackathon-playbook MCP to the skills. Ghost Tour: no claim without a record."
- CAP (end card): **Ghost Tour** / ghost-tour-rho.vercel.app / github.com/sivaratrisrinivas/ghost-tour

## Full voice-over (for timing and TTS)

> You've got ten minutes to see a flat in New York, and a broker who wants you to decide today.
> The building's history is public: every leak, no-heat complaint and hazardous violation. But it sits in city datasets nobody opens in a hallway.
> Ghost Tour turns those records into a script for the viewing. Type the address… and, if you know it, the apartment.
> Each stop is one card: what to look at with your own eyes, and what to ask. This unit alone has 149 violations on file, 137 still open.
> Every number links to the city's own record. Nothing is said that a record doesn't back up.
> And when the broker says "that was fixed"… you have a polite answer, built from the records: one hundred eighty-seven leak or mold records still open, the oldest since 1996. Can I see the paperwork?
> Six stops, room by room, built for one hand and a rushing broker.
> On a laptop the night before, the same tour gets a sidebar and keyboard controls.
> I built it with Kiro, spec first: eighteen requirements, a design and a task list, written before the code.
> Steering files keep that rule in front of the agent every session. The validator re-derives every number and date from the records, and drops any stop that says more than its evidence.
> Hooks re-run the tests and a golden set of real buildings whenever the agent touches a rule, so a rule change can't quietly lose its evidence.
> Every step is logged, from the hackathon-playbook MCP to the skills. Ghost Tour: no claim without a record.

## Deliverables

1. `ghost-tour-demo.mp4` (1920x1080, 30 fps, under 3:00).
2. `ghost-tour-demo.srt`.
3. The YouTube link, plus the title and description used.
   - Suggested title: **Ghost Tour: NYC building records as a viewing script (Kiroween 2026)**
   - Suggested description: the one-line pitch, the live URL, the repo URL, "Built with Kiro", and the music credit if any.
4. A raw, uncut full-flow screen recording of S3 to S7 as a backup.
5. A short note listing anything that differed from this script: numbers, labels, timings, or shots that were dropped.

## Final check before upload

- [ ] Under 3:00; product on screen by 0:20; the problem is no longer than 15 s.
- [ ] Every number spoken or captioned is visible on screen at that moment and matches it.
- [ ] No "Showing saved records" banner in any shot.
- [ ] The ghost visibly moves on the home page in S1 and S3.
- [ ] The broker reply in S6 is held long enough to read in full.
- [ ] No personal browser data, notifications or other tabs visible.
- [ ] Music is licensed or royalty-free and credited, or there is none.
