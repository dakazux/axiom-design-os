# Blind comparisons, December 2026

- **Round 2:** AXIOM 2.4.0 against superpowers 7.1.0. **Won, six verdicts to none.**
- **Round 1:** AXIOM 2.2.0 against superpowers 7.1.0. Lost, five verdicts to one.
- **After round 2:** what 2.5.0 changes, and eight faults we then found on our own winner.

[superpowers](https://github.com/obra/superpowers) is not a design tool. It teaches an agent to
think, plan, test and review. That is what makes both results worth reading.

# Round 2

## The plan
Committed before the first page was built, and unchanged since:

> Three sides: AXIOM 2.4.0 alone, superpowers 7.1.0 alone, both together. Two new briefs that
> neither kit has seen: a Turkish knife maker (choose a knife, order it) and an English paper
> conservator (trust them, ask for an estimate). Unlike round 1, neither is a booking tool. One attempt per page,
> same model, and every side may now start fresh agents where its instructions ask for a reviewer.
>
> Three judges, shuffled letters, told nothing. Each ranks the three pages of each brief without ties. What counts:
> 1. AXIOM against superpowers: six pairings. Better means at least five.
> 2. Both against superpowers alone: six pairings, same rule. Four is a draw in all but name.
>
> Whatever comes out is published here.

## Verdicts
First, second, third:

| | Judge 1 | Judge 2 | Judge 3 |
|---|---|---|---|
| Paper | AXIOM, both, superpowers | AXIOM, superpowers, both | AXIOM, superpowers, both |
| Knife | AXIOM, both, superpowers | AXIOM, both, superpowers | AXIOM, both, superpowers |

1. **AXIOM against superpowers: six of six.** By the plan that means better. The knife page won
   by 9 to 12 points of 70. The paper page was closer: 5, 1 and 5.
2. **Both against superpowers alone: four of six.** By the plan that is a draw.

Average of three judges and two briefs, 1 to 10:

| | AXIOM | superpowers | Both |
|---|---|---|---|
| First impression on the phone | **8.7** | 7.7 | 8.3 |
| Clear at once | **8.5** | 7.7 | 8.0 |
| Idea | **9.2** | 7.8 | 8.7 |
| Type, colour, craft | **8.5** | 8.0 | 7.8 |
| Phone effects | **9.0** | 7.8 | 8.0 |
| Finishing the task | **8.7** | 7.3 | 8.5 |
| Desktop | **8.7** | 7.8 | 8.5 |

"Looks machine-made?" AXIOM: *no* six times. superpowers: *a little* six times. Both: three
times each.

## What it cost

| | AXIOM | superpowers | Both |
|---|---|---|---|
| Tokens for two pages, as the builders' runs report them | 2.39 million | **1.30 million** | 2.84 million |
| Fresh agents asked, knife and paper (six allowed) | 4 and 4 | 2 and 3 | 5 and 6 |

## Neutral tools

| | Lighthouse performance | Lighthouse accessibility | axe-core findings |
|---|---|---|---|
| Paper, AXIOM | 73 | 100 | 1 rule |
| Paper, superpowers | 70 | 100 | 0 |
| Paper, both | 88 | 100 | 0 |
| Knife, AXIOM | 100 | 100 | 0 |
| Knife, superpowers | 99 | 100 | 0 |
| Knife, both | 99 | 100 | 0 |

The three paper pages draw in WebGL, and the test machine has no graphics card. Their speed
scores say little about a real phone.

## What we take from it
1. **The effect was the errand.** On one page you tear the sheet where yours is torn, on the
   other you cut the word for the food you cut. The same stroke brings the advice and ends up
   in the letter or the order. All three judges came back to this, on both pages.
2. **Looking found what measuring could not.** Every script had passed the knife page while its
   main gesture chose the wrong knife for six of seven words. The outside review caught it.
3. **Our gate was closed on both winners.** On the paper page one reviewer had said "a little
   machine-made"; three judges then said no. On the knife page the review had passed, but the
   gate could not read scores written the way its own form suggests. The second is fixed in
   2.4.1. The first is a weakness: one word from one person flips too easily.
4. **More process was not more design.** Both kits together cost the most and came behind AXIOM
   alone every time.
5. **Two things gave a page away.** Pictures drawn by code that imitate photographs: steel, wood,
   stains, torn edges. And stock parts: a filled button beside an outlined one, a note with a
   coloured stripe on its left. AXIOM's knife page swapped its imitations for flat drawings after
   the first review, and nobody in this round called it machine-made again. One judge missed the
   desire a real picture creates.
6. **Where superpowers was better:** on the paper brief it was clearer (8.7 against 8.0) and
   better made (9.0 against 8.3). Its code review also finds wrong behaviour, such as advice for
   the wrong damage, that our gate does not look for.
7. **The winners still had faults nobody caught before the judges.** Cut "watermelon" and you
   get the bread knife, then the advice not to buy it if your bread comes sliced. How to
   photograph the sheet is explained only after the mail has been opened.

## Limits
- **Two briefs are two results, not six.** The three judges saw the same pages.
- **Everyone is an agent of one model family:** builders, reviewers and judges, and much of AXIOM
  was written with it. They may share a taste. Agents are not visitors, Chromium is not an iPhone.
- **We wrote AXIOM, the briefs and the judges' questions.** The briefs ask for effects that suit
  phones, which is what AXIOM is for.
- **Not perfectly blind.** Three background messages from the session that ran the test reached
  the judges. One named superpowers and asked whether we were ahead; none said which page was
  whose. No judge opened a file outside the pages.
- **A copying mistake of ours** left 15 pictures out of two knife pages, AXIOM's and
  superpowers'. A judge noticed. We restored them, and all three judges tried both pages again
  before their verdict.
- **The last page was cut short.** The knife page made with both kits was told to finish after
  five of six looks, because of time. It had already taken longer than any other.
- As in round 1, the builders worked inside this repository and could see its short project
  rules, the superpowers side too.

# After round 2: what 2.5.0 does about it

No new pages and no new verdicts. We tried the new looks on pages of round 2, where the faults were
already known. The limits above hold here too: every reviewer is an agent of one model family.

| What went wrong | What changed |
|---|---|
| A touch chose the wrong knife (2) | the phone audit touches the words of every control and asks who answers |
| One voice closed the gate (3) | a second person looks, and hears of the first only after giving an answer |
| Drawn photographs gave pages away (5) | "a photograph or an honest drawing" in the dealt cards, the build step and the critique |
| Nobody looked for wrong behaviour (6) | a second reviewer who does not judge beauty and tries to catch the page saying something false |
| Almost twice the tokens | the gate stops after a review that would ship the page, every screen is on two pictures, every limit is on one page instead of in the scripts |

## Touch
On the faulty version of the knife page the audit now names the same six words the reviewer had found,
and it stays quiet on the six finished pages. It also tries the widths between phone and desktop, and
there it fails one of our two winners: AXIOM's paper page slides sideways on a 768px tablet.

## Two people
Three pages had been called "a little machine-made" by one fresh reviewer. We asked a second one each
time. Twice both named the same thing, imitated paper on one, bread and steel on the other: closed.
The third was our winning knife page: the first pointed at glossy drops and rust, the second said no.
There the gate stays open and the remark becomes a warning. Over all, 17 fresh reviewers saw five
pages, 11 said "a little", and ten of them pointed at a picture first.

## Behaviour
The new reviewer reads the page and its scripts, then uses it by touch in eight ways: change your
mind, skip a step, leave and come back, tap twice, and so on. It got three pages whose main task
worked: both superpowers pages as they stood before its own code review, and our finished winner.

- **It finds most of what superpowers' own reviewers find.** On their knife page it named four of the
  five important faults; the fifth, a page that slides sideways on wide screens, the phone audit
  catches now. On their paper page it named the critical one, an answer that opens scrolled down.
  It missed what shows only in the code, such as a lost WebGL context.
- **Two agents agreed.** Neither knew of the other, and both called the same six things on the paper
  page wrong.
- **It finds things they had not named.** Tap an order button twice and you order two knives. Tap
  "It's wet now" twice in the bar and the phone wants to dial. Both are still on the finished pages.
- **Our winner had eight.** It had passed every script we have. Choose another knife after ordering,
  and the receipt, the message and "copy" still order the first. Leave and come back, and the order
  shows the big knife for 18.500 TL while the bread knife for 16.500 TL is what goes out.
- We repeated nine findings by hand. All nine were real.

The same faults came back on page after page, so a script looks for three of them now. The rehearsal
has a visitor in a hurry, who taps everything twice, then leaves with the form filled in and comes
back. The honesty check names numbers and addresses nobody can reach. In a few seconds they found
the lost choice on both pages that had it, the stray second tap on one of three, and the dead address
on all three. The first page they corrected was our own example. `states.md` says how to build it
right, with ten lines against the stray tap that we tried on all three pages.

## Cost
Weighted tokens: new input 1.25, repeated input 0.1, output 5.

| | Round 2 | 2.5.0 |
|---|---|---|
| A design review | 0.2 to 0.4 million, three per page | 0.5 million, once |
| A behaviour look | none | 1.0 to 1.7 million, once |
| After the gate was first open | 1.0 and 1.5 million, for the same page a little better | the rule says stop |

So the new looks use up about what stopping saves. For comparison, superpowers' code reviews of the
same two briefs took 0.6 and 0.95 million. We have not built a page with 2.5.0 yet, so the sum is
a calculation, not a result, and we expect AXIOM to stay the dearer of the two.

# Round 1

AXIOM 2.2.0 against superpowers 7.1.0.
**AXIOM lost: five of six verdicts went to the other side.**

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

The changes are in 2.3.0. Round 2 measured them together with those of 2.4.0, so it cannot say
which one helped.

## Limits
Builders on both sides were told not to start other agents and to review their own work. Both kits
ask for a separate reviewer, so neither was used at full strength.

Two briefs, one attempt each, one model family for builders and judges. The builders worked inside this repository
and could see its short project rules, the superpowers side too. Agents are not visitors, Chromium is not an iPhone. A
different pair of briefs could turn out differently.
