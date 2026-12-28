# States, consequences and honesty

Most designs are drawn full, fast and correct. People meet them empty, slow and
wrong.

## Every view has
| State | It answers |
|---|---|
| Empty, first time | what this will be, and the one way to start |
| Empty, after a filter | what was searched, and how to widen it |
| Loading | under 300ms nothing; then the real layout's shape; over 5s say what is happening |
| Partial | what is here, what is missing, retry only the missing part |
| Error | what happened, whether data is safe, what to do. In the reader's words |
| Offline or stale | how old this is |
| Success | what happened next, not "Success!" |
| Too much | 200 items, a 60-letter name, a price in the millions |

Skeletons copy the final layout exactly or they cause the shift they should hide.

## Consequences
| Action | Before | After |
|---|---|---|
| Reversible (archive, move) | nothing; just do it | visible undo, 8s or more |
| Costly (pay, send, book) | show exactly what will happen: amount, date, to whom | receipt that can be found again |
| Irreversible (delete account) | name what is lost; type or hold to confirm | confirmation, grace period if possible |

Undo beats "Are you sure?". People click through questions.

## After the first answer
In December 2026 fresh agents tried to catch three pages out: two built with superpowers, before its
own code review, and one finished with AXIOM. A straight first pass worked on all three. Then the same
faults came back:

| What happened | Seen on | Build it so |
|---|---|---|
| The visitor changed their mind; the receipt, the message, "copy" or the bar still spoke of the first choice | 3 of 3 | one state, one `render()` that writes every place that mentions it. A change after the receipt rewrites it or closes it |
| The first tap moved the page, the second hit what lay under the finger by then: another product, a phone call | 3 of 3 | the ten lines below |
| Larger text pushed words, a price or the close button off the screen | 3 of 3 | try it: `look.mjs <page> --do "zoom 200; swipe up 500"` |
| An address nobody can reach, marked nowhere | 3 of 3 | a mark in the source at every placeholder, and a line in your report |
| Left and came back: the browser put the fields back after the script had run, so the ticks said one thing and the words another | 2 of 3 | `render()` on `pageshow` too |
| Reload: the order was gone without a word, once with another product in its place | 2 of 3 | keep the unfinished order in `sessionStorage`, and say that you do |
| A tab left open for days promised old dates | 2 of 2 | work dates out when they are shown, and again on `visibilitychange` |

```js
// A quick second tap was meant for what stood there before the page moved.
let last = { t: -1e4 };
addEventListener("click", e => {
  if (!e.detail) return;                                  // keyboard, screen reader, script
  const on = e.target.closest("label")?.control ?? e.target.closest("a, button, input, select, summary, [role=button]") ?? e.target;
  const quick = e.timeStamp - last.t < 500 && Math.hypot(e.clientX - last.x, e.clientY - last.y) < 24;
  if (quick && on !== last.on) { e.preventDefault(); e.stopImmediatePropagation(); return; }
  last = { t: e.timeStamp, x: e.clientX, y: e.clientY, on };
}, true);
```
The same button may be tapped as fast as anyone likes, so a stepper still counts. Put it before the
other scripts. What answers to `pointerup` instead of `click` has to ask the same question itself.

## Friction on purpose
Not every step should be fast. Slow down where a mistake is expensive, where
understanding is the point, or where the visitor would regret speed. Name the step
and the reason in the direction sheet. Friction that protects the business rather
than the visitor (hard to cancel) is not this; it is the next section.

## Never
- Extras or marketing consent switched on in advance
- "No thanks, I hate saving money"
- Countdown, stock or "12 people viewing" that is not true and live
- Costs that appear at the last step
- Leaving harder than joining: same number of steps, same channel
- Ads or upsells dressed as content or as system messages
- A paler, smaller or missing "decline"

`honesty-audit.mjs` catches many of these in the act; `honesty.md` says what to do instead.

## First use
Let people do the real thing with sample content. The sample leaves with their first own
entry; if it stays, they order it. What could not be taken along is named in the summary and
in the message that is sent, not only in a corner. Teach in place, once, when it
matters. A tour of five tooltips means the screen did not explain itself.
