# Critique: look at it, and prove it

The scripts catch known faults. They cannot see that a page is dull. Open every
file the gate saved (`.axiom/shots/`), phone first, and answer in writing.

First you, then someone who did not build it: `eyes.mjs review <page>` prints exactly what to
give them, the `axiom-design-review` agent if it is installed, or any fresh agent or person.
Not your reasoning. Their answer goes into `.axiom/review.json` word for word.

## 0. Use it
From the walk through the main task, answer:
- How many taps and fields from landing to done? Which could go?
- Is the promise that matters most to this visitor on the first phone screen?
- After every action, is the *consequence* visible next to the finger? A wheel that
  changes the day must show the day where the eye already is.
- Is each unusual control at least as precise as the plain one it replaces? If a
  swipe can overshoot, add detents, a limit at boundaries, and plain buttons.
- Do the facts agree? Times, prices, totals and promises on different parts of the
  page must not contradict each other. An arrival and a departure from the same stop look
  like a contradiction until both are labelled.
- Can someone who would rather call do it from the first screen?
- Add my own data to the sample: is the sample gone, and are price and total mine?
- Scroll back up after finishing: does the first screen know?
- What happens after "send"? The confirmation is a designed screen: what was booked,
  how to change it, how to keep it.

## 1. Perceive: what is there
Look at `mobile-first-screen-bars.png` briefly: that is how a link opens on a phone, with the
browser's own bars. Then without looking back:
- What did I see first, second, third?
- What is this, and for whom?
- Which site does it remind me of? "Any startup" means back to the direction.
- Which theme is it wearing? If "industrial" or "artisan" describes it, see "No costume".
- After the whole page: which one moment would I describe to a friend? None is a finding.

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
| Use | Was the main task quick, precise and finished properly? |

0 absent, 1 ordinary, 2 someone would screenshot it. Pass: 11 of 16, no zeros.
Idea and Type need a 2, and "machine-made" a plain no. First drafts usually land at 7-9. If yours scored 14, look again.

A tell score of 0 is no argument here. In our own blind comparison, pages that scored 0 and
4 were still called "a little machine-made" by judges who only looked. One builder had
noticed: it gave its own type a 1, wrote "not a poster by itself", added up 14 of 16 and
shipped. Seeing a flaw and passing anyway is why your own score does not open the gate.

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

`mobile-screen-*.png` show what a scrolling visitor meets. `mobile-full.png` is for
rhythm only: fixed bars are hidden and scroll effects are frozen in it.

## Common misses
- One orphan word on the last headline line, or a break inside a phrase
- Desktop that is a phone layout with empty sides
- Everything the same distance apart
- Text on a picture that is readable only in this crop
- Landscape: does the pinned part fit in 390px of height?
- Dots and marks at small sizes: `i` and `ı`, `ş` and `s` must differ at a glance
- The same information offered twice
- The end of the page: does it finish, or stop at a grey footer?
- Long names, empty lists, errors (`states.md`)

Save scores, findings and what changed to `.axiom/critique.md`.
