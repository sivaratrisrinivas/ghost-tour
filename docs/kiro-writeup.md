# How I built Ghost Tour with Kiro

_Blog post for Kiroween 2026. The step-by-step log is in [KIRO_USAGE.md](../KIRO_USAGE.md)._

You're looking at a flat in New York. You get ten minutes. The broker is in a hurry, and other people are waiting at the door. You see a stain on the ceiling, and the broker says, "Oh, that was fixed."

Was it? The city knows. Every leak, every no-heat complaint and every pest report is public. But nobody reads eleven and a half million records on the stairs.

So I built **Ghost Tour**. You type the address, or tap "Use my location". You get a short script for the visit: where to look, what to ask, and a link to the city record behind every line. At one building in the Bronx, the app can tell you: "The city still lists 187 leak or mold records as open, the oldest since Jul 1996. Could you show me the repair paperwork?"

- Watch the demo: https://www.youtube.com/watch?v=GOkFMkgc_Xs
- Try it: https://ghost-tour-rho.vercel.app
- Code: https://github.com/sivaratrisrinivas/ghost-tour

## The one rule

The app has one rule that beats every other rule: **no claim without a record.** If the app says a number, that number has to come from records you can open and check.

That rule changed how I worked with Kiro. An app that says things about someone's next home can't run on "the AI probably got it right". So every part of Kiro I used had the same job: make the AI's work easy to check.

## I wrote the plan first

Before any code, Kiro wrote three files in `.kiro/specs/ghost-tour/`:

- **What the app must do** (`requirements.md`). Each rule is one short line that can be tested. Rule 4 says every number and date on a card must come from that card's records. It also says a card with no records is never shown.
- **How it will work** (`design.md`). This file has the shape of the data, the list of words each check looks for, what happens when something fails, and later, how many taps each screen takes.
- **The to-do list** (`tasks.md`). Kiro did one task at a time, each with a time limit. After each task it ran the tests, ticked the box, wrote one line in the log and saved the work.

The rules became the names of the tests, for example "drops candidates without BBL or BIN (R1.4)". When I changed my mind during the hackathon, the change went into the plan before it went into the code. "One main thing per screen" became rule 16. The card-by-card layout became rule 17, the laptop layout rule 18, the colours rule 19, and "Use my location" rule 20. Writing rule 16 showed that two older rules no longer fit, so I fixed them in the plan. They didn't just break quietly.

The plan grew from 8 rules to 20 in five days. It stayed useful because each new rule was written down before it was built.

## Notes Kiro reads every time

Kiro calls these "steering" files. Five of them sit in `.kiro/steering/`, and Kiro reads them at the start of every session:

- **The product** (`product.md`): who it's for, the problem, and the one rule. It also says that if AI is ever used to reword a line, the new line has to pass the same check.
- **The tech** (`tech.md`): the tools, plus a table of the city datasets, their key columns and their date formats. **I checked that table against the live city data on day 1.** It caught a trap. The 311 data has one kind of building number (BBL) but not the other (BIN). The building department's data has the opposite, and it stores dates as text. Because the table was written down, no later task had to guess a column name.
- **The layout of the code** (`structure.md`): which part does what. The code that fetches data never writes sentences, the checks have no side effects, and the screen never counts anything itself. So every number you see goes through code that can be tested.
- **My design taste** (`design.md`): every time I corrected the look, the `learn-taste` skill wrote the correction down with my words and the reason. Two examples: "every main task takes at most 2 taps after typing" and "never turn off zoom". Two of these rules became automatic checks: a test for zoom, and a lint rule that bans icon libraries.
- **How we work** (`session.md`): for example, stop when the session gets long, and hand over with a ready-made prompt for the next session.

This is why the work stayed the same across many sessions. Each new session started by reading these notes, the plan and the log, so it never had to learn the setup again or guess a column name.

## Checks that run on their own

Kiro calls these "hooks". Three of them live in `.kiro/hooks/`:

- **Test on save.** When Kiro changes the code that fetches data, applies the rules or builds the tour, all the tests run.
- **Golden check on rule change.** When Kiro changes a rule, the app rebuilds the tour for 4 real buildings and 1 apartment and checks that every card still has the records it should. To prove the check worked, Kiro broke a rule on purpose: it removed the word `PLASTER` from the leak check. The check found 141 lost records across 3 buildings and failed. Once the word was back, it passed again.
- **Submission guard.** This one blocks a commit if the licence file is missing or the `.kiro` folder is hidden from git. It caught a problem in its very first test. The test command itself contained the words "git commit" before the licence file existed, so the guard blocked it.

One surprise: the save hooks showed their results to me, not to the AI, so Kiro still ran the tests by hand to be sure. A Kiro helper agent looked this up in the Kiro docs and confirmed it. The same answer told us which hook file format was current.

## A second opinion on what to build

Kiro can connect to outside tools through MCP. I connected a hackathon playbook and asked it for advice at the start of each phase. It changed real choices:

- "Put it online in the first hour" moved my first deploy from day 3 to day 1.
- "Get one full path working first" made me finish an ugly but working tour before the last three rules.
- It cut two extra datasets and set a date to stop adding features.
- "Have one moment that shows the idea" made the broker's "that was fixed" the heart of the demo.
- "Give every feature a time limit" kept one feature under 90 minutes and another under its 2-hour limit. That one took about an hour.

## Skills for the look and feel

Kiro skills are packs of know-how you can load for one job. I loaded each one before its task:

- `mobile-native`: room for the phone's notch, text boxes big enough that the phone doesn't zoom in, and buttons big enough for a thumb.
- `choreograph`: one moving thing at a time, never a row of items sliding in one after another.
- `apple-design`: show one card at a time.
- `emil-design-eng`: hover effects only on a mouse, and no animation when you use the arrow keys.
- `prototype`: three different colour ideas on one page, so I could flip between them and pick one.
- `anidoodle`: the hand-drawn ghost on the home page. It went in steps. First a short brief, then one still picture that I approved, then the moving version. After that, three fresh helper agents reviewed it, one per round, and none of them had seen it being built. Round 1 said the ghost looked frozen. Round 2 said it got cut off at the edge, and its head looked like a mop. Round 3 said "ship it, with small fixes".

## Plan first, or just talk?

I did both, for different jobs.

- **Plan first** for everything that says something about a building: fetching the data, the rules, the check and the tour. Here a special kind of test did the real work. Instead of checking one example, a property test tries a hundred random ones each run. One test slips a random, unrelated number into any part of a card and makes sure the check catches it. Writing that test showed a gap: words like "three leaks" or "dozens of complaints" would get past a check that only looks for digits. So number words are banned too.
- **Just talk** for the look and feel. I said things like "one main thing on one screen", "treat it as a phone app and a website together" and "where's the motion?". Even then, each request went into the plan, with its tap count, before the code. Then my corrections went into the taste notes, so the next session didn't make the same mistake.

What I'd do again:
- Check the outside data on day 1 and write down what I found.
- Turn the most important rule into a check and tests before building any feature.
- Write one line in a log after every step. That log is why this post was quick to write.

## By the numbers

- 20 rules in the plan, and 33 tasks done. I skipped the optional "AI rewording" task, and the app uses no AI at all when it runs.
- 223 tests, plus a set of 4 real buildings and 1 apartment with 14 cards that must keep their records.
- 3 city datasets from 3 city agencies, plus the city's address search, all joined per building. 5 rules, and 0 AI calls.
- Live: https://ghost-tour-rho.vercel.app · Code: https://github.com/sivaratrisrinivas/ghost-tour · Demo: https://www.youtube.com/watch?v=GOkFMkgc_Xs
