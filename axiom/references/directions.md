# Directions: from a dealt hand to a design

`deal.mjs` exists because asking a model to "be original" returns its second
most likely answer. The hand is chance. Your work is making it inevitable.

## Pick
For each hand write one line: "For [subject], this means ___."
- Take the hand whose line names something only this subject has.
- If two are close, take the one you would not have thought of.
- You may swap **one** card. Write down why. "Safer" is not a reason.
- If all three are truly wrong, deal again once. Not twice.

## Turn cards into decisions
Write this sheet before code, at most a screen long:

| Decision | Comes from |
|---|---|
| Idea in one sentence, containing a noun from the subject | hand + subject notes |
| Ground, ink, signal as OKLCH values | colour card, sampled from a named thing in the subject |
| Display and text face | type card + the search below |
| Phone first screen, sketched in words | composition card |
| Phone navigation | shell card |
| Images, and where they really come from | material card |
| Signature motion and what the thumb does | signature card |
| How it moves, in one word (`motion.mjs list`), and how heavy it is | subject notes |
| Rhythm: one word per screen, e.g. loud, quiet, dense, work | copy, and the section below |
| Type ratio | register, `typography.md` |
| One step that is slow on purpose, or "none" | `states.md` |
| What this page refuses to have | anti-reference |

Test: replace the subject's name with a competitor's. If the sheet still works,
it is not a direction yet.

## The made thing
A strong page has one element that visibly took longer than the rest: an illustration
that reacts, a true diagram, a working tool. Decide what it is, and that using it moves
the visitor toward the goal. Give it about half your effort. The rest of the page may be
plain, but it must be finished: every state, every edge, the confirmation too.

If the dealt idea and the visitor's task pull apart, the task wins. An original control
that is slower than a list is a poster, not an interface.

## Rhythm
Write the page as a row of words before it is a row of sections: `loud / quiet / dense /
work / quiet`. No word twice in a row.
- **One lead per screen.** One headline, picture or control. If two compete, one steps back.
- **Quiet is made, not left over.** One sentence, set well, on a screen that holds nothing
  else. It goes before the thing that matters, not between everything.
- **Dense is allowed.** A price list at full strength reads as confidence after a quiet screen.
- The motion audit prints how full each phone screen is and warns when all are alike.

## Type search
1. Turn the type card into 3 physical properties (width, contrast, terminals).
2. List 6 candidates. Cross out the first 3; they came from habit.
3. Set the real headline in the remaining 3, at 390px, and look.
4. Check the characters you need. Turkish: `ğ Ğ ı İ ş Ş ç ö ü`, and set `lang` so
   uppercase `i` becomes `İ`.
5. Check the licence. Self-host WOFF2, subset it, at most 2 families and 120KB.
   Preload the display face and set `size-adjust` on the fallback so nothing jumps.

## Colour from the subject
Name the thing ("wet slate, the lit side"), then write its value. Build ground,
ink, one signal, and a step either side of the ground. Amounts matter more than
hues: decide roughly 70/25/5 or something stranger, and keep it. Check contrast
on the real pairs, in sunlight terms: 4.5:1 is the floor for text, not the goal.

## Copy
- Headline: a fact, an offer or an odd truth about the subject. Not a promise.
- Buttons name what happens: "See Saturday's tables", not "Get started".
- Write in the audience's language natively. Do not translate English slogans.
- Delete the first sentence of every paragraph and see if anything is lost.

## Images
Use the client's own, or make true diagrams, or go type-only. If you cannot get a
real picture, change the material card. A grey box or a stock handshake is worse
than a page designed to need no picture.
