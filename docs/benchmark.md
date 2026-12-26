# Blind comparison, December 2026

AXIOM 2.2.0 against [superpowers](https://github.com/obra/superpowers) 7.1.0.
**AXIOM lost: five of six verdicts went to the other side.**

superpowers is not a design tool. It teaches an agent to think, plan, test and review.
That is what makes the result worth reading.

## How
- Two invented clients: a ferry line (Turkish, find the next boat, reserve a car place) and
  a shared pottery kiln (English, does it fit, book a shelf). The same brief for both sides, no photographs.
- Four pages, one builder agent each, same model, one attempt, nobody to ask. Tokens for ferry
  and kiln: 332,000 and 223,000 with AXIOM, 341,000 and 331,000 with superpowers.
- Three judges, also agents, in different orders. They got the pages as P and Q with
  shuffled letters, did the task by touch, and were told nothing about who made them.

## Verdicts

| | Judge 1 | Judge 2 | Judge 3 |
|---|---|---|---|
| Ferry | AXIOM, narrow | superpowers, narrow | superpowers, narrow |
| Kiln | superpowers, narrow | superpowers, clear | superpowers, clear |

Average of three judges and two briefs, 1 to 10:

| | AXIOM | superpowers |
|---|---|---|
| First impression on the phone | 7.8 | **9.1** |
| Clear at once | 8.5 | 8.7 |
| Idea | 8.1 | **9.1** |
| Type, colour, craft | 7.8 | **8.9** |
| Phone effects | 8.8 | 8.6 |
| Finishing the task | **9.2** | 7.5 |
| Desktop | 7.5 | **8.4** |

"Looks machine-made?" AXIOM pages: *a little* five times, *no* once. superpowers pages: *no*
five times, *a little* once. AXIOM's own score had called its two pages 4 and 0 out of 100.

## Neutral tools

| | Lighthouse performance | Lighthouse accessibility | axe-core findings |
|---|---|---|---|
| Ferry, AXIOM | 100 | 100 | 0 |
| Ferry, superpowers | 97 | 100 | 1 rule |
| Kiln, AXIOM | 100 | 100 | 0 |
| Kiln, superpowers | 68 | 100 | 1 rule |

The 68 is unfair: that page draws in 3D and the test machine has no graphics card.

## What we take from it
1. **A low tell score is not a good design.** It says that known faults are absent. It could
   not see a missing headline, an industrial costume or a finale made of coloured bands.
2. **The other side asked first.** It wrote down the visitor's question, weighed three ways of answering
   it, and styled the winner. AXIOM started from a dealt look. Its instructions now begin with the question.
3. **One of our cards caused it.** "One size for everything on the first screen" produced a
   first screen without a lead. The card is gone.
4. **Our phone was too tall.** The audit looked at 844px; with browser bars a phone shows about
   664. On the kiln page the line saying what is for sale vanished there. That is now a warning.
5. **We had accused the other page wrongly.** Our overlap check failed the superpowers ferry page
   for text inside a closed table that nobody can see. Fixed, with a test.
6. **What held up:** finishing the task, effects that serve it, speed, and access.

The changes are in 2.3.0. They have **not** been measured in a second round. Until they are, the table above is
the record.

## Limits
Two briefs, one attempt each, one model family for builders and judges. The builders worked inside this repository
and could see its short project rules, the superpowers side too. Agents are not visitors, Chromium is not an iPhone. A
different pair of briefs could turn out differently.

Both kits work together: superpowers for how to work, AXIOM for how it should look and what must be
measured.
