---
inclusion: always
---

# Session rules (from the user, apply in every session)

## Context budget
- If this session's context passes about 150k tokens, stop starting new tasks. Finish or cleanly pause the current task (tests green, tasks.md and KIRO_USAGE.md updated), then end the session.
- When ending for context, give the user one exact copy-paste prompt for the next session. Template:

```
Continue building Ghost Tour. Read .kiro/steering/*.md, .kiro/specs/ghost-tour/{requirements,design,tasks}.md and KIRO_USAGE.md first.
Last completed task: <N. title>. Next task: <N+1. title>.
Open issues / notes: <anything half-done, failing, or awaiting approval>.
Rules: implement tasks.md one task at a time; after each task run tests, tick it in tasks.md, add one line to KIRO_USAGE.md.
No claim without a record. App must work without an LLM. Never gitignore .kiro.
Ask me before installing anything big, changing the stack, or deploying.
```

## Approvals already given (2026-11-30)
- Stack and dev dependencies: Next.js (create-next-app, TypeScript, App Router, Tailwind), Vitest, fast-check, tsx.
- Stop order: severity, then record count.
- Evidence links: per-record Socrata JSON links, plus an HPD Online building link in the summary header.
- Still needs asking: deploying to Vercel, any new large dependency, the AI provider for the optional task.

## Working rules
- Implement tasks.md one task at a time. After each: run tests, tick the box, add one line to KIRO_USAGE.md, commit locally.
- Do not push or deploy without asking.
