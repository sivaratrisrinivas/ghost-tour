# Build the Ghost Tour demo video

> **Note (2026-12-04):** the final video has no voice-over. `VOICEOVER.md`, `VOICEOVER-alternates.md` and `timing.json` were removed, so the voice-over steps below are historical.

You are making the hackathon demo video for Ghost Tour, a live web app. Work in this repo. Do not change app code under `src/`. Do not commit any `.mp4`.

## What the product is

Before you view a rental flat in NYC, Ghost Tour turns the building's public city records into a 10-minute walkthrough script: where to look and what to ask, with every line linked to the city record behind it. The users are renters standing in a hallway with a phone, a broker rushing them and 10 minutes to look. The app's one rule is **no claim without a record**.

- Live site: https://ghost-tour-rho.vercel.app
- Demo building: 2182 Barnes Ave, Bronx, apt 154. Direct link: https://ghost-tour-rho.vercel.app/tour?bbl=2043220025&bin=2049433&label=2182+BARNES+AVENUE%2C+Bronx&apt=154

## The story (10 beats, 89 s total)

Each beat joins the next with "but" or "so". The current voice-over is `docs/demo-video/VOICEOVER.md`; you will rewrite it first (see the next section). The beat windows are in `docs/demo-video/timing.json`. The picture must fit those windows, because the user records the voice in one take and it gets split into these beats.

| # | Window | What's on screen |
|---|---|---|
| 1 | 0–8 s | The app's home screen on a phone: the ghost with the lantern, "What the walls won't tell you.", the address box. Words beside it: YOU GET TEN MINUTES. **Frame 0 is the YouTube thumbnail**, so it must already look finished. |
| 2 | 8–17 s | A short black intertitle "BASED ON CITY RECORDS" (about 0.9 s), then the real NYC Open Data page for *Housing Maintenance Code Violations* (https://data.cityofnewyork.us/d/wvxf-dwi5). Push in until **"Rows 11.5M"** is large by 13.9 s. |
| 3 | 17–25 s | Back to the phone. Type "2182 Barnes", tap the "2182 BARNES AVENUE, Bronx" suggestion (~20.5 s), type apt 154, tap Show (~22.8 s). Words: ADDRESS IN. SCRIPT OUT. |
| 4 | 25–35 s | Stop 1, "This flat". Push in on the facts line: **149 records … (137 still open)**, readable at ~28 s. Then Look, then Ask. Words: NOT A REPORT. A SCRIPT. |
| 5 | 35–42 s | Tap "See the records (149)" (~36 s), then "View city record" (~38.4 s). The city's own JSON record opens on the phone. Ease the white page in over 0.4 s or more, so it doesn't flash. Words: EVERY LINE HAS A RECEIPT. |
| 6 | 42–50 s | Tap "Done, next" (~43 s) to reach "Bathroom & ceilings". Push to Look (stains, soft plaster), then to the broker line "That was fixed" (~48 s). Words: THEN THE BROKER CUTS IN. |
| 7 | 50–62 s | Tap "That was fixed" (~51 s). The reply fills the frame and holds 52.6–60.6 s with a slow creep: "Thanks. The city still lists **187** leak or mold records as open, the oldest since **Jul 1996**. Could you show me the repair paperwork…?" This is the high point of the film. |
| 8 | 62–67 s | Wide. Tap "Done, next" through the remaining stops (vary the gaps; don't use a uniform rhythm), then "Done, finish" (~65.4 s): "That's the tour." with the cheering ghost. Words: ROOM BY ROOM. IN TEN MINUTES. |
| 9 | 67–82 s | Black intertitle "BUT WHO CHECKS THE APP?" (about 0.9 s). Then card 1: "No claim without a record. A rule Kiro reads every session." with BUILT SPEC-FIRST IN KIRO. beside it. Card 2 slides in at ~74.4 s: "**223 tests** ✓ rerun every time a rule changes" (~75.5 s), then "**5 real buildings** ✓ checked: no stop lost its evidence" (~77.3 s). |
| 10 | 82–89 s | Dip to black. Black title card: the ghost, GHOST TOUR, RUN THE ADDRESS FIRST., ghost-tour-rho.vercel.app in amber, and a small credit line BUILT WITH KIRO · DATA FROM NYC OPEN DATA. A slow 2 % push to the end. |

**Check the numbers on the live site before you build.** If any of 11.5M, 149, 137, 187, Jul 1996, 223 or 5 differs, stop and report it; don't change it on your own. Get 223 from `npm test` and 5 from `npm run golden`. Every number the voice says must be readable on screen during its beat.

## How it must look (the user's rules; all must hold)

- **The real app, recorded from the live site.** No mockups and no retyped UI. Capture it at a phone size (390×844 CSS px, DPR 3, mobile emulation) so the text stays sharp when the camera pushes in.
- **One world, one camera.** The phone, the Open Data page and the Kiro cards sit side by side in one space. Every change of scene is a camera move (pan or push), never a hard cut or a slide transition. The camera pushes in on every tap. Nothing is frozen for more than about 1 s: holds creep slowly.
- **The phone is about 88 % of the picture height** in wide shots.
- **Words get their own column**, to the right of the phone, never over the UI. They are tracked capitals (letter-spacing about 0.2 em) that fade in and out. Each fact appears once on screen.
- **A24 trailer look:** a 2:1 letterbox (60 px black bars top and bottom at 1920×1080), a muted, warm, grainy grade (warm shadows, cream highlights, never teal or olive), intertitles on black, and a black end title card. **Frame every shot for the 960 px picture between the bars**, so the bars never cut the phone, a button or a line of text. Grain must still show after YouTube's compression; test by re-encoding 10 s at 8 Mbps.
- **Amber `#ffb340` is the only accent.** It must stay amber after the grade, not ochre. The app's own teal record links are allowed.
- **No terminal, code or jargon on screen.**
- 1920×1080, 60 fps, H.264, 60–90 s (target 89 s).

## Write a more compelling voice-over script (do this first)

`docs/demo-video/VOICEOVER.md` holds the current script. Your job is to beat it, then build the picture to your new script. The user will read it aloud in one take on a phone, in their own voice.

**What "compelling" means here.** A judge who hears it once should be able to say back the story in one sentence: *a renter catches a broker's "that was fixed" with the city's own record.* The broker moment (beat 7) is the emotional peak, so everything before it builds tension and everything after it releases.

**Hard rules (each one is checked; break none):**
1. **South Park's but/therefore chain.** Each beat joins the one before it with "but" or "so" (spoken "so", not "therefore"), never "and then". Write the chain as a one-line summary at the top of the script, then check that every beat follows from it.
2. **Everyday words only.** Use words a 12-year-old says out loud. No "leverage", "seamless", "empower", "revolutionize", "AI-powered", "unlock", "game-changer", "dataset", "platform" or "solution", and no tech or legal jargon. Concrete nouns (stairs, ceiling, stain, broker, paperwork) beat abstract ones (transparency, insights, data).
3. **First person, with contractions.** "I'm seeing a flat", not "Renters view apartments". The speaker is the renter, so it's *their* viewing, *their* broker.
4. **Every number spoken is on screen when it's said**, in its beat: eleven and a half million (beat 2), a hundred and forty-nine and a hundred and thirty-seven (beat 4), a hundred and eighty-seven and nineteen ninety-six (beat 7), two hundred and twenty-three tests and five real buildings (beat 9). Write numbers as spoken words. Don't add a number that isn't on screen.
5. **No claim without a record.** Say nothing about the building that the city's records don't show. Don't say "dangerous", "illegal", "the landlord is lying" or "this flat has mold". Say what the city *lists*. No legal advice.
6. **Fit the windows.** Each paragraph is one beat and must be speakable, at a slow trailer pace (about 2.3 words a second), inside the `target_s` for that beat in `timing.json`: 7, 8, 7, 9, 6, 7, 11, 4, 14 and 5 s. Count the words and show the count next to each paragraph. Key words land on the beat's `anchor` time where one is given.
7. **Kiro gets one honest beat (9).** Name it once ("Kiro", said KEE-roh). Say what it did in plain words: the app was built from a written spec with one rule it checks every session, and changing a rule reruns the tests and checks real buildings. No praise words.
8. **End on the action.** The last line tells the listener what to do ("run the address first") and then names the product.

**Craft (what makes it better than the current one):**
- Open on a specific, felt situation in under 3 seconds (time pressure, the broker), not on the product or a statistic.
- Give the broker a voice: one short, breezy line in quotes that the user can act.
- Beat 7 answers that line calmly and politely: the renter asks, they don't accuse. End it on a question to the broker.
- Vary the sentence length: short punches (3–5 words) next to one longer line per beat. Cut every word that doesn't move the story.
- Avoid trailer clichés ("In a world…", "What if I told you…") and rhetorical questions to the audience, except the one beat 5 needs to set up proof ("But why trust an app?" or better).
- Read it aloud yourself (count syllables if you can't) and rewrite anything that trips the tongue.

**Process:**
1. Write **three** genuinely different versions (for example: quiet and intimate; tense and clipped; wry and funny), each as 10 paragraphs.
2. Score each against rules 1–8 (pass/fail) and on a 1–5 scale for: the hook in the first 3 s, the peak at beat 7, how naturally it reads aloud, and how easy it is to retell in one sentence. Show the table.
3. Pick the best, or merge the best lines, and say why.
4. Overwrite `docs/demo-video/VOICEOVER.md` in its current format: the one-line chain at the top, the reading notes, "stay silent for 3 seconds" before beat 1, each beat as a numbered paragraph with its time limit in brackets and a one-line delivery note (energy, pace, where to breathe), 2 s pauses between paragraphs, "stay silent for 2 seconds" after the last line, and the recording tips at the bottom. Put the two runner-up versions in `docs/demo-video/VOICEOVER-alternates.md`.
5. If your script needs different on-screen words (the capital-letter lines in the words column), change them to match it, keeping each fact on screen once. If it needs a beat's window to move, update `timing.json` and keep the total at 60–90 s.
6. **Stop and show the user the chosen script, the scores and the alternates before you build the picture.** Build only after they approve.

## Deliverables

0. The new `VOICEOVER.md` and `VOICEOVER-alternates.md`, approved by the user before step 1.
1. `out/ghost-tour-demo-picture.mp4`: the silent picture, with every beat inside its `timing.json` window. Keep `out/` out of git.
2. A local page to watch it: serve the folder on http://127.0.0.1:8765 with a `watch.html` that plays the video and lists the 10 beats as clickable times.
3. A short report: the tools used, the actual time of each tap and each number on screen, and anything that didn't match this brief.

## Later (not part of this job)

The user records the voice-over on a phone in one take. After that comes: denoise, split at the 2 s pauses, fit paragraph N into beat N, master to −14 LUFS with true peak ≤ −1 dBTP, write an `.srt` from the actual words, and mux. Leave room for that, and don't make synthetic voices or add music.

Ask before installing anything large.
