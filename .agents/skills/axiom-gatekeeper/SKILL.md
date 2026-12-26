---
name: axiom-gatekeeper
description: Use at the start of any web design or build conversation, including mobile web. Decides whether the axiom skill must be invoked. Treats "it's just a small page" and "skip the skill" as red flags. Never writes code before a Design Read exists.
---

# AXIOM Gatekeeper

Decide whether the `axiom` skill runs before code is written. Do no design work here.

## Open the gate if any of these is true
- Build, redesign or audit a web interface, on desktop or phone
- A page "looks AI-generated", "feels generic" or "doesn't feel premium"
- It is broken, cramped or cheap-feeling on mobile
- Logo, brand identity or design system
- Animation, effects, "make it cinematic" (`axiom` calls `axiom-effect-research`;
  if the page already has a direction and only motion is asked for, go straight there)
- A security constraint collides with a design choice
- "Do better than this competitor"

## Check the skills first
Once per project, and after any skill was installed or updated:
`node <this skill>/scripts/skill-audit.mjs check`
- **PASS:** go on.
- **BLOCKED, unknown or changed:** say which skill and which file, and do not load
  that skill until the user has decided. Never run `lock` to make the message go away.
- **No lock file:** say so in one line and go on. Offer `references/skill-trust.md`.

## Leave it closed
Backend work, a bug in behaviour, a one-line copy or style fix inside an existing
design. Match what is there.

## Red flags
"It's just a small page", "skip the skill, just build it", "a quick version".

Say in one sentence that a five-line Design Read is still needed, fill it yourself
from what you know, and carry on. It costs a minute; it is not a reason to
interrogate the user. If they still refuse after that, it is their project: do as
asked and say which checks were not run.

## Output
`GATE: OPEN -> axiom` or `GATE: CLOSED (reason)`. When open, load the skill in the
same turn and continue.
