# Critique: look at it, and prove it

The scripts catch known faults. They cannot see that a page is dull. Open every
file the gate saved (`.axiom/shots/`), phone first, and answer in writing.

Best done by someone who did not build it: the `axiom-design-review` agent if it is
installed, or any subagent given only the screenshots, the gate output, the Design
Read and this file. Not your reasoning.

## 1. Perceive: what is there
Look at `mobile-first-screen.png` briefly, then without looking back:
- What did I see first, second, third?
- What is this, and for whom?
- Which site does it remind me of? "Any startup" means back to the direction.

## 2. Understand: what each part is for
Name the job of every block on the phone page. Two blocks with the same job: merge.
No job: delete.

| 0-2 each | Question |
|---|---|
| Idea | Could this page belong to anyone else? |
| Type | Would the headline hold as a poster with everything else gone? |
| Composition | One dominant thing, and tension, on the phone screen? |
| Colour | A decision in clear proportions, or a neutral with an accent? |
| Rhythm | Do sections differ in density, or repeat one band? |
| Detail | Alignment, line breaks, numerals, punctuation, optical spacing? |
| Copy | Does it say things only this subject could say? |

0 absent, 1 ordinary, 2 someone would screenshot it. Pass: 10 of 14, no zeros.
First drafts usually land at 6-8. If yours scored 13, look again.

## 3. Predict: what will go wrong
For the main task, one thumb, first visit: where does the person hesitate, what will
they misread, what happens after the tap?

## Findings need evidence
Write the three weakest places as *place, evidence, consequence, change*:
> phone, price list: label 13px and price 14px in the same grey (screenshot 2), so
> nothing leads and prices are read last. Price to 22px ink, label stays.

Evidence is a measurement, a gate line, or a named spot in a screenshot. "Ugly",
"improve spacing" and "feels off" are not findings yet: find out why it feels off.
Reviewers may disagree; the one with evidence wins, and with evidence on both sides
the user decides. Mark pure taste as taste. It counts, but it does not block.

Fix all three, run the gate again, look again.

## Common misses
- One orphan word on the last headline line, or a break inside a phrase
- Desktop that is a phone layout with empty sides
- Everything the same distance apart
- Text on a picture that is readable only in this crop
- Landscape: does the pinned part fit in 390px of height?
- The end of the page: does it finish, or stop at a grey footer?
- Long names, empty lists, errors (`states.md`)

Save scores, findings and what changed to `.axiom/critique.md`.
