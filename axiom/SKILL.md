---
name: axiom
description: Use when building, redesigning or auditing any web interface that has to look designed, on phones first - landing pages, portfolios, product sites, web apps, mobile web; when a page "looks AI-generated", "feels generic" or "doesn't feel premium"; when it breaks or feels cheap on mobile; when creating a logo or identity; or when design collides with security constraints. Deals a direction, builds mobile-first, and measures the result in a real browser.
---

# AXIOM: Design Operating System

Two things make a page look machine-made: the most likely choice at every step,
and nobody looking at the result. AXIOM replaces the first with a dealt
direction and the second with measurements plus your own eyes on screenshots.

"Looks good" is not evidence. A gate run and a named flaw you fixed are.

## Order

`$AXIOM` is the folder this file is in. Read a reference when you reach its step, not before,
and never the source of a script: `references/gate.md` has every command, rule, limit and way out.

1. **Recall.** `node $AXIOM/scripts/memory.mjs list`. Brand decisions there are settled.
2. **Design Read.** Five lines, before any code (`references/design-read-template.md`).
   Fill it from the request and the repo. Ask only for what you cannot infer.
3. **Subject notes.** Ten concrete facts about the subject: materials, tools,
   words insiders use, numbers, a thing that goes wrong. Copy, colour and motion
   come from here. Never invent facts about a real client; mark placeholders.
4. **Deal.** `node $AXIOM/scripts/deal.mjs --register <cinematic|editorial|instrumental|minimal>`
   gives three hands. The register is the YOĞUNLUK line of the Design Read: choose it
   first and deal once. First write the visitor's
   question and three ways to answer it, then pick a hand and turn it into a direction
   (`references/directions.md`). An existing brand overrides any card.
   Tokens: `color.mjs build` (`references/color-system.md`); scale and leading:
   `references/typography.md`.
5. **Two openings.** Build only the first phone screen for two of the hands, with real words
   and type. `eyes.mjs openings a.html b.html --question "..."`; someone who did not build
   them chooses.
6. **Build at 390px first**, then widen (`references/mobile.md`,
   `references/craft-floor.md`, `references/states.md`). Real copy from the start. A picture is a
   photograph or an honest drawing, never a photograph drawn by code (`directions.md`, "Images").
7. **Motion.** Use the `axiom-effect-research` skill. One signature, driven by the
   thumb on phones and big enough to remember; the audit measures it. Start from its
   tested recipes and one motion character.
8. **Use it.** Before any gate, do the visitor's main task by touch, start to finish:
   `node $AXIOM/scripts/look.mjs <page> --do "tap Reserve; fill Name = Ada; tap Send"` puts every
   step on one picture. Then do it badly: overshoot, skip a field, go back. Fix what made
   you pause (`references/critique.md`, part 0).
9. **Gate.** `node $AXIOM/scripts/gate.mjs <file|url> --spec motion-spec.json --tokens tokens.css`
   reports a profile (tell, hand, craft, access, honest, colour, speed, motion) and puts every
   screen on two sheets. Add `--src <folder>` for the code, `--task task.json` for a rehearsal,
   `--strict` to prove no step was skipped. While fixing, run only the row that failed.
10. **Critique.** Open the two sheets and follow `references/critique.md`. Then ask two people
   who did not build it, at the same time: `eyes.mjs review <page>` (is it good?) and
   `eyes.mjs behaviour <page>` (does it ever say something false?). Fix what both name in one
   go, return to 9 once, and stop. Ask for another review only if the last one would not ship
   it. Three at most; then the user decides.
11. **Security.** Fill the table in `references/owasp-2025-checklist.md`. A static
   page may answer most rows with `out-of-scope` and a reason. No empty cells.
12. **Memory.** Record what was decided and what it rests on
    (`references/memory-schema.md`).

## Read only when it applies

| The work has | Read |
|---|---|
| a logo or identity (after 1-4) | `references/logo-identity-system.md` |
| charts, dashboards, metrics | `references/data-viz.md` |
| an AI feature, agent or generated UI | `references/ai-interfaces.md` |
| more than one language, RTL, or non-English text | `references/international.md` |
| a shared component library, Figma, several teams, or its value in money | `references/systems.md` |
| more than one brand | `references/color-system.md`, "Several brands" |
| "how mature is our design system?" | `references/maturity-rubric.md` |
| a codebase others will maintain | `references/code-hygiene.md` |
| a buyer or law asking for proof of accessibility | `references/conformance.md` |
| prices, trials, consent, scarcity, or a client who wants a countdown | `references/honesty.md` |
| open questions about users, or a variant to rehearse | `references/research.md` |

Audit of an existing page: 1, 2, 8, 9, 10, then fix what they show. No deal unless
a redesign was asked for.

## Gate

| Score | Meaning |
|---|---|
| under 15 | pass |
| 15-30 | refactor, then run again |
| over 30 | hard block |

A failure in any other row of the profile blocks too; no average hides it.
Warnings need a fix or a reason. Exit code 2
means *not verified*, so say that rather than "passed".

- A tell the client owns (their logo is violet) is waived with its reason:
  `--waive violet-accent:"brand colour since 2014"`. Your own taste is not a reason.
- Do not dodge a detector. Swapping violet for teal in the same layout lowers
  the score and leaves the same page. Change the idea.

## Done means

`gate.mjs --strict` open: Design Read, OWASP table, memory, an outside choice between two
openings, an outside review with Idea and Type at 2, and an answer to everything the behaviour
look found wrong. "Machine-made" from one person asks a second (`eyes.mjs second`); the gate
closes when both name the same thing. Never sign for any of them. If you cannot start one, ask
the user to look; if nobody can, the gate stays closed and you say so. Tell the user the score,
what the looks changed, what you kept and why, what stays unverified (iOS Safari and real
devices, unless you used one), and which content is placeholder.
