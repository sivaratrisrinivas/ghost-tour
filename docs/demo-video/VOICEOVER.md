# Voice-over recording script (demo video v2)

**How it was written.**
- **The playbook:** the product is on screen right away, and the narration tells you what you're looking at. Problem first, then product. Spoken, concise and confident. Pause for the wow moment. About 60–90 s.
- **South Park's rule:** each beat joins the next with **but** or **therefore** (spoken as "so"), never "and then". The connector words are marked ⟨BUT⟩ and ⟨SO⟩ so you can see the chain; don't stress them.
- **Talk like you'd explain it to a friend at a table.** Say "I", use contractions, and say what's happening as it happens. The opening is a "say you're…" scenario rather than a personal story, because you didn't actually view this flat.

Read it once out loud before you record. If a phrase doesn't sound like you, change it to how you'd say it, but **keep every number exactly**, because each one is on screen when you say it.

The whole read is about 85 s, with 10 lines and **one file per line**.

## The chain

| # | Beat | Joined by |
|---|---|---|
| 1 | You have ten minutes and a broker in a hurry | |
| 2 | The building's history is public, but nobody can dig through it on the stairs | **but** |
| 3 | So I built Ghost Tour: type the address and get the viewing as cards | **so** |
| 4 | You shouldn't take an app's word for it, so every number opens the city's record | **but → so** |
| 5 | The broker says "that was fixed", so you have a polite answer from the records | **but → so** |
| 6 | An app like this could easily make things up, so it was built spec-first in Kiro with checks that catch it | **but → so** |
| 7 | Close: run the address before your next viewing | |

## The lines

### vo-01 · over the home screen, ghost floating · about 7 s
> Say you're seeing a flat in the Bronx tonight. You get maybe ten minutes, and the broker's already got the next people waiting on the stairs.

Easy, a bit wry. This is a situation every renter recognises.

### vo-02 · NYC Open Data scrolling · about 8 s
> ⟨BUT⟩ But that building's whole history is public. The city's written up eleven and a half million violations. You're just not going to dig through that on the stairs.

A small, knowing smile on the last sentence.

### vo-03 · typing the address, picking the building, adding apt 154 · about 7 s
> ⟨SO⟩ So I built Ghost Tour. I type the address, pick the building, and put in the apartment number.

Narrate as you'd do it: plain, unhurried.

### vo-04 · the first card · about 9 s
> Now the viewing's a stack of cards. This first one's the flat itself: a hundred and forty-nine violations on file, and a hundred and thirty-seven still open.

Slow down on the numbers and let "still open" sit for a moment.

### vo-05 · tap "See the records", then the city's record opens · about 6 s
> ⟨BUT⟩ But you shouldn't take an app's word for that. ⟨SO⟩ So every number opens the city's own record.

### vo-06 · next card, bathroom; the "That was fixed" line · about 7 s
> Next stop's the bathroom. It says look at the ceiling for stains or soft plaster. But say the broker jumps in: "Oh, that was fixed."

Do the broker's line in a breezy, slightly too-quick voice, just a hint of it.

### vo-07 · the reply fills the screen (the wow moment) · about 11 s
> ⟨SO⟩ So I tap that, and I've got something to say back. The city still lists a hundred and eighty-seven leak or mold records as open, the oldest from nineteen ninety-six. ... So, could I see the repair paperwork?

Take a real breath at the "...". The last question is friendly and genuinely curious, not a gotcha. This is the line judges should remember, so don't rush it.

### vo-08 · cards flick through to the cheering ghost · about 4 s
> I go room by room like that, and that's the viewing.

Light, almost a shrug.

### vo-09 · the steering file and the hooks · about 14 s
> ⟨BUT⟩ The scary part of building this was the app making something up. ⟨SO⟩ So I built it spec-first in Kiro. The rule "no claim without a record" sits in a steering file the agent reads every session, and every time a rule changes, hooks rerun two hundred and fourteen tests and check five real buildings.

Steady, matter-of-fact. "Scary" with a slight smile, since it's a ghost app. Say "Kiro" as KEE-roh.

### vo-10 · end card · about 5 s
> That's Ghost Tour. Next time you're seeing a flat, run the address first.

Warm and lower. Stop after "first" and don't add anything.

## How to record

- **Where:** a small room with soft things in it (a bedroom or closet). Avoid kitchens and bathrooms, which echo. Turn off fans and the AC, and put the phone in airplane mode.
- **Phone:** the voice recorder app at its best quality (WAV, or M4A at 48 kHz). Hold the phone 15–20 cm from your mouth, slightly to the side, at the same distance every time.
- **Each file:** 2 s of silence, the line, then 1 s of silence. Two or three takes in one file is fine, with a 2-second gap between them. If you stumble, pause and restart the line without stopping the recording.
- **Names and place:** `vo-01` … `vo-10` (`.wav` or `.m4a`) in `docs/demo-video/vo/`.
- **Check:** play one back on headphones and listen for hum, echo or crackle on loud words.
