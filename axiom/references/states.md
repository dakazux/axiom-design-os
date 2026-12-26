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
