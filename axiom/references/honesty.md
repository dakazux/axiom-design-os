# Honest interfaces

```bash
node scripts/honesty-audit.mjs <page>
node scripts/honesty-audit.mjs <page> --report honesty.md     # for a client or their lawyer
```

The audit opens the page three times: now, 37 minutes later, and with other dice. A
deadline that moved with the clock is real. One that starts again was never a deadline.
A "12 people are viewing" that changes with `Math.random` is a lie with a number in it.

| Finding | Do instead |
|---|---|
| `resetting-timer` | the real date and time, or no timer |
| `invented-number`, `pressure-claim` | the number from stock, with its age, or nothing |
| `preselected-consent`, `preselected-extra` | off until chosen |
| `dearer-default` | the cheapest, or no default |
| `no-refusal`, `quiet-refusal` | same layer, same size, same weight, one tap each |
| `confirmshaming` | "No thanks" |
| `hidden-renewal` | "30 days free, then 9 euros a month" beside the button |
| `back-trap`, `exit-popup` | let people go; they come back to places that did |
| `unnamed-assistant` | "You are talking to an AI" before the first message |

A true claim is waived with its proof: `--waive pressure-claim:"stock API, refreshed each
minute"`. "Marketing wants it" is not a proof. Write the refusal into memory instead.

## Only a person can answer
Full price from the first screen? As easy to leave as to join? Real reviews, and how is
that checked? A refused choice left alone afterwards? Advertising marked? The report lists
these as open. Do not fill them in from the page.

## The law, as of December 2026
You are not the client's lawyer. Say which rule a pattern touches, and stop there.

- **In force in the EU:** the Unfair Commercial Practices Directive (false time limits are on
  its blacklist), the Consumer Rights Directive (no extras switched on in advance; since
  19 June 2026 a withdrawal function for online contracts that can be withdrawn from), GDPR
  consent, and Article 50 of the AI Act (since 2 August 2026 people must be told that they
  talk to an AI, unless it is obvious).
- **Not in force:** the Digital Fairness Act. The Commission published it on 11 November 2026
  as a proposal, COM(2026) 1100. It would ban ten patterns outright and others case by
  case. Parliament and Council can still change it. "DFA compliant" means nothing today.

The proposal was read here through law firms' summaries, not in full. Before you quote it to
a client, open the text and check the date.
