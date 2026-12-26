# Proof of accessibility

In the EU the European Accessibility Act has applied since 28 June 2025 to listed
consumer products and services, e-commerce among them. Microenterprises that provide
services are exempt. The usual yardstick is EN 301 549, which points at WCAG. Whether it
applies to a client is a question for their lawyer, not for you.

```bash
npm i -D axe-core                                   # optional, more rules
node scripts/access-audit.mjs <page> --report acr.md
node scripts/access-audit.mjs <page> --report acr.md --review review.json
```

The report lists all 55 A and AA criteria of WCAG 2.2. Software fills in the failures.
Everything else says "To be reviewed", because automation cannot see whether an alt text
is true or a heading makes sense. A person records the rest:

```json
{ "1.1.1": { "result": "Supports", "note": "12 images checked against their purpose", "by": "initials, date, NVDA + Firefox" } }
```

`Supports` is refused where a failure was measured. Never fill in a review yourself
unless you did that check, and say what you used. A buyer who asks for a VPAT wants the
official template from ITI; this table is the material for it.

## New in WCAG 2.2, and easy to miss
| | Means | Who checks |
|---|---|---|
| 2.4.11 Focus Not Obscured | a sticky bar may not cover the focused thing | access audit |
| 2.5.7 Dragging | everything draggable also works with taps | flagged; try it |
| 2.5.8 Target Size | 24x24 CSS px or enough space around | mobile audit; aim for 44 |
| 3.2.6 Consistent Help | contact sits in the same place on every page | you |
| 3.3.7 Redundant Entry | do not ask twice in one process | you |
| 3.3.8 Accessible Authentication | allow paste and password managers; no puzzles | you |
