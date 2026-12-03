# Demo video v2: brief and storyboard (awaiting approval)

Sources: hackathon-playbook MCP (`/playbook/pitching#the-demo-video`, `/playbook/submission`, the blog post "best tech stack": 60–90 s, product on screen right away, narration says what you're looking at, auto-zoom and smooth cursor, voice-over with captions, never slide-only). anidoodle `launch-video.md` (clean register, one world and one camera, words in their own column, no eyebrow text, no terminal jargon on screen, first frame is the thumbnail, end card held 3 s or more, captions never over the UI).

## What was wrong with v1 (`ghost-tour-demo.mp4`, 1:48)

1. **It plays as slides.** Every shot uses the same template (phone left, eyebrow and headline right, caption under it) and hard cuts between them. There is no camera move and no zoom on a tap.
2. **The product is too small to read.** The phone is about 45 % of the frame height, so the Look, Ask and reply text can't be read at 1080p, never mind on a laptop at half size.
3. **Facts appear twice.** "149" in a big headline beside a phone that also says 149 breaks the design rule that a fact appears once.
4. **Captions sit on the picture** and run into the phone and the cards.
5. **The first frame (the thumbnail) is a terminal** showing `curl` and a count of "0". The terminal shots (`curl`, `npm test`) are jargon to most judges.
6. **It's off-brand.** The green "proof" accent isn't in the app, whose only accent is amber `#ffb340`.
7. **It's long.** 1:48 against the playbook's 60–90 s, with near-empty holds (the "6 stops" frame, a "…" loader on the end card).

## The film in one sentence

At a viewing, Ghost Tour turns a building's city records into what to look at and what to ask, and every line opens the record behind it.

## Rules for v2

- **75 s** (max 90 s), 1920x1080, 60 fps, H.264, `-14 LUFS`.
- **Clean register:** black canvas, one accent (amber), the system font the app uses. No eyebrows, no gradient titles, no glow, no bouncy easing.
- **One world, one camera.** The phone stays on stage the whole time at about **88 % of the frame height**, and the camera pushes in on each tap (Screen-Studio-style auto-zoom) and eases back out. Words get their own column to the right, 3–7 words each, and each says something the screen does not already say.
- **Frame-exact, sharp capture.** The app is rendered by headless Chromium driven one frame at a time (`--enable-begin-frame-control`) at DPR 3. That avoids the blur and dropped frames of screen recorders. The ghost moves.
- **Captions** ship as a `.srt` sidecar for YouTube, not burned over the UI.
- **Every spoken number is visible in the frame** at the moment it's said.

## Storyboard

The recorded voice-over text in `VOICEOVER.md` replaces the voice-over column below wherever they differ.

| # | Time | Picture (camera) | Words column | Voice-over |
|---|---|---|---|---|
| 1 | 0:00–0:05 | Home on the phone, ghost floating with its lantern. This is also the thumbnail. Slow push in. | What the walls won't tell you. | "You've got ten minutes to see a flat in New York, and a broker who wants a yes today." |
| 2 | 0:05–0:12 | The phone slides left. NYC Open Data's HPD violations page scrolls in a browser card beside it. | 11.5 million violations, public | "Every violation the city ever issued is public. Nobody reads it in a hallway." |
| 3 | 0:12–0:22 | Back to the phone. Zoom on the field: the ghost raises its lantern, `2182 Barnes` is typed, a suggestion is tapped, the ghost drifts off. | Type the address | "Ghost Tour turns those records into a script for the viewing." |
| 4 | 0:22–0:32 | Apt 154 → Show. Stop 1 card; the camera pushes to the facts line, then Look, then Ask. | Look here. Ask this. | "One card per stop: what to look at, and what to ask. This flat: 149 violations, 137 still open." |
| 5 | 0:32–0:38 | Tap "See the records", then "View city record": the city's JSON opens. | The city's own record | "Every number opens the record behind it." |
| 6 | 0:38–0:52 | "Done, next" → Bathroom & ceilings. Pause on *"That was fixed"*, tap, and the camera fills the frame with the reply. **Hold 4 s.** | That was fixed. | "Then the broker says it was fixed. You answer from the records: 187 leak or mold records still open, the oldest since 1996. Can I see the paperwork?" |
| 7 | 0:52–0:58 | "Done, next" four times, quickly; "Done, finish" → the cheering ghost, "6 of 6 stops cleared". | Six stops, one hand | "Room by room, in one hand." |
| 8 | 0:58–1:09 | The phone steps aside. One split frame: requirement R4 on the left, the validator code on the right; a "209 tests pass" line ticks on. | Built spec-first with Kiro | "Built with Kiro, spec first. Steering keeps one rule in front of the agent, and hooks re-run 209 tests and a golden set of real buildings on every rule change." |
| 9 | 1:09–1:15 | End card: the ghost still, **No claim without a record.**, `ghost-tour-rho.vercel.app`. Held 4 s. | | "No claim without a record. Ghost Tour." |

## Decisions needed

1. **Voice.** No voice is available on this machine. Options:
   - (a) You record the voice-over lines yourself on your phone, one file per line. This sounds best and is the most honest.
   - (b) I install Kokoro, a local, Apache-2.0 voice. The download is about 330 MB, so it needs your approval.
   - (c) You give me an OpenAI or ElevenLabs key. The script text is sent to that company.
   - (d) I reuse v1's voice track and re-time the picture to it.
2. **Music.** None (recommended), or a short score composed for it that you listen to and approve first.
3. **Length.** 75 s, as above, or a longer 2:00 cut.
