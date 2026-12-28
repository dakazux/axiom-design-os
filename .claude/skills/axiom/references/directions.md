# Directions: from a dealt hand to a design

`deal.mjs` exists because asking a model to "be original" returns its second
most likely answer. The hand is chance. Your work is making it inevitable.

## First the answer, then the look
The deal decides how the page looks. It must not decide what the page *is*.
1. Write the visitor's question in their words, and the fact about the subject that makes
   it harder than it seems ("do they fit" is also "are they dry").
2. Write three different ways a page could answer it: a list, a tool, a picture that is
   the timetable. Not three styles. Say in a line each why two of them lose.
3. Only now pick a hand, for the way that won.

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
| Its one large line: the visitor's question, or the answer | step 1 above |
| The moment they will describe to a friend, and what of theirs is in it | "The made thing" |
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

**Carry it through.** What the visitor picked, typed or built at the top comes back
later, changed: their car in its lane, their pots in the fire. A finale made of coloured
bands and advice is where a page turns into a leaflet. The confirmation shows the same
thing in its new state, and so does the first screen when they scroll back up.

**A tool still needs an opening.** An efficient first screen with no large line reads as
settings. Build the first screen of *two* hands before anything else, real words and real
type. `eyes.mjs openings` puts them side by side at 390x664 in random order; someone who
did not build them says which one stops them. Take over what the loser did better.

**No costume.** Worn paint, hazard stripes, plus-sign grids, stencils for "industrial";
kraft paper and stamps for "handmade": that is a theme, not a subject. A material earns
its place when it does something: it is measured, moved, or read. And a figure people
came for is never distressed, cut or redrawn past the point where a 4 is a 4.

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
- Write headings a person would say aloud. A page of clipped maxims ("Cold pots are wet
  pots.") sounds generated, however good each one is. One is a voice, five are a tic.
- Buttons name what happens: "See Saturday's tables", not "Get started".
- Write in the audience's language natively. Do not translate English slogans.
- Delete the first sentence of every paragraph and see if anything is lost.

## Images
**A photograph or a drawing, never a photograph drawn by code.** In December 2026 seventeen fresh
agents looked at five pages made without photographs. Eleven called what they saw "a little
machine-made". Ten of the eleven pointed at a picture first, not at layout, type or words, and
nine of those meant paper, steel, rust, water or bread made by a script and dressed as real.
What gave it away:
- grain that is equally dense everywhere, noise poured into an outline and cut off at its edge
- soft bevels, airbrushed shade, a drop shadow
- drops like marbles, all with the same highlight from the same side
- two hands on one page: a crude flat icon beside a lit object, shiny drops on a flat drawing

So, in this order:
1. **Ask for one real picture.** The hands, the tool, the place. Tell the user it is worth more
   than anything you can draw, and leave its place ready. A generated photograph of a real shop,
   product or person is an invented fact, not a stand-in.
2. **Or draw, and let it be a drawing:** flat shapes in the page's own inks, one line weight, a
   cut-out, a section, a diagram from real numbers. Shade with a second ink, never with a blur.
   One knife page threw its rendered steel away for that. From then on, the only picture anybody
   called machine-made was the one that had kept its gloss: drops and rust on a wet blade.
3. **Or no picture.** Change the material card. A grey box or a stock handshake is worse than a
   page that needs none.

One hand draws them all: same line, same inks, from the largest picture to the last icon.
