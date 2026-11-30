---
inclusion: always
---

# Product: Ghost Tour

## One line
Before you view a rental flat in NYC, Ghost Tour turns the building's public records into a 10-minute walkthrough script: where to look and what to ask, with every line linked to the city record behind it.

## Who it's for
NYC renters about to view a flat. They have about 10 minutes, a broker rushing them, and other people waiting. They use a phone, standing in a hallway.

## The problem
Building history (leaks, no-heat complaints, pests, hazardous violations) is public in NYC Open Data. Existing tools (Blockr, Building X-Ray, Landlord Ledger, Rentlogic, Who Owns What, ApartmentIQ) give a report of numbers to read at home. Nobody turns the records into actions at the moment of the viewing.

## What Ghost Tour does differently
A room-by-room action script for use during the viewing: look here, ask this, here's the proof.

## The rule that overrides everything: no claim without a record
- Every sentence that states a fact about a building must trace to at least one record ID with a source link.
- A stop with zero evidence records is never shown.
- Every number or date in stop text must be derivable from that stop's evidence. The validator in `src/lib/tour/validate.ts` enforces this at runtime and in property tests.
- AI (if enabled) may only rephrase template text. Its output passes the same validator or the template text is used.
- General tips (the "still check these basics" list) contain no claims about the specific building and are labeled as general.

## Honesty requirements
- Show data freshness: "records as of <date>" per dataset.
- Say that old violations may still show as open even if they were fixed.
- Plain, friendly English. No legal advice. Short disclaimer on every tour.
- Honest empty state: "No ghosts on record. Still check these basics."

## Tone and look
Haunted but clean: dark theme, subtle ghost icons, lantern/flashlight motif. Readability first, spooky second.

## Out of scope
Cities other than NYC, accounts, saved tours, payments, native apps, scraping listing sites, crowdsourced reviews, flood claims about a specific flat, "died in this house" data, HPD Complaints and DOHMH Rodent datasets (cut per playbook review).
