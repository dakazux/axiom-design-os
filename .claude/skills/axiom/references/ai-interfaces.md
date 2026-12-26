# Interfaces with an agent or generated UI

Read this only when the product itself uses AI: it acts for people, writes for
them, or assembles screens. A normal page does not need it.

## How much may it do alone?
Fill one row per capability before designing.

| Capability | Level | Reversible? | Worst case | Who checks |
|---|---|---|---|---|
| *draft a reply* | *suggest* | *yes* | *odd tone* | *user, before sending* |

Levels: **suggest** (person does it), **assist** (does it when asked),
**act with approval**, **act and report**. Let people set the level per
capability, not once for everything. Irreversible or costly actions stop at
"approval", whatever the setting. New users start low.

## Before, during, after
1. **Preview the intent.** The plan as a short list in plain words: what, where, to
   whom, cost. Editable, not just yes or no.
2. **While acting.** A running list of steps, folded by default. Stop is always
   visible and stops now. People can correct mid-way without starting over.
3. **Afterwards.** What was done, what was not, undo per step, sources. It is still
   there tomorrow.

## Honest uncertainty
- Say what is uncertain and why ("two invoices match"), then offer the choices.
- A percentage only if it is calibrated. Otherwise it is decoration.
- Hand over to a person with the context attached.
- Mark generated content. Never let it pose as a person. In the EU a chat must say that it is
  an AI, at the latest with the first message (`honesty.md`). Say it in text, not by icon.
- Show reasons people can check (sources, inputs used). A long "thinking" text is
  not an explanation.

## Generated UI
You design the parts and the rules; the model only arranges them.
- It picks from a closed set of components with typed props. No free HTML or CSS.
- Written limits: at most one primary action, a fixed place for navigation, prices
  and consent text come from data and never from the model.
- Every generated view has a fixed fallback, plus loading, partial and failed.
- Same request, same person: same layout. Adapt between visits, not under a finger.
- People can see that it adapted, and turn it off.

Tells of careless generated UI, checked by eye:
- moved or renamed controls between two visits
- a card, a chart and three buttons for a question that needed one sentence
- no way back to the standard view
- focus and screen reader order broken after an update (use a live region, keep focus)
- layout that fails with long words, RTL or an empty result

Test with 20 stored prompts, including nonsense and hostile ones. Run the gate on
each result. Treat model output as untrusted input (OWASP A05).
