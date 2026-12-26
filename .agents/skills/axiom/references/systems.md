# When the job is a design system

Systems fail in adoption, not in craft. Read this for shared component libraries,
not for a single site.

## Start from use
Count what products really contain: buttons, inputs, type sizes, greys. Build the
ten things that appear everywhere. Each component ships with its states, its
keyboard behaviour, one good example, one wrong example, and when *not* to use it.

## Four ways it dies
| | Sign | Cure |
|---|---|---|
| Museum | perfect, and nobody may touch it | a way to contribute that takes days |
| Translation gap | design file and code disagree | tokens generated from one source; code is the truth |
| Scope trap | every edge case before release | let products build one-offs; adopt after the third |
| Style guide in disguise | colours and fonts only | ship behaviour, not pictures |

## Contribution
Small team: one owner decides. Several teams: anyone proposes, owners review.
Many products: teams own components under shared rules. Move on when the queue
hurts, not before.

## Numbers worth having
Share of UI built from the system, overrides per component, time from proposal to
release, days until products take an update, age of deprecated parts still in use.
Overrides are feedback: five teams overriding one padding means it is wrong.

## Agents write interface code too
Without a page that says what a token is for, an agent makes up names that look right
(`--color-primary-600`). The browser drops the line and nobody sees an error.

```bash
node scripts/tokens.mjs guide tokens.css --out design/tokens.md     # then name it in AGENTS.md
node scripts/tokens.mjs guide tokens.css --check design/tokens.md   # in CI: fails when stale
```
The guide comes from the CSS: a comment behind a token is its description, `/* proposed:
why */` marks an idea nobody may use yet, `/* deprecated, use --x */` one that is leaving.
All three survive the trip to DTCG and back. An `llms.txt` is for public documentation
sites; inside a repository agents read `AGENTS.md`.

## Is it used?
```bash
node scripts/tokens.mjs use tokens.css --src apps/shop --src apps/admin --min 80
```
| | Read from | High use, but |
|---|---|---|
| Reach | share of colours that come from a token | says nothing about right or wrong use |
| Conformity | colours typed by hand although a token exists; invented names | low: the guide is not read |
| Trust | not in the code. Ask each team: did you look here first, would you again? | low: people use it because they must, and leave when they can |

Overrides are the nearest trace of trust. Compare teams by reading their code with them,
never as a ranking: a ranked team hides its overrides.

## What is it worth?
`saved = hours not spent rebuilding x rate`, `cost = hours of the people who run it x rate`.
Return = (saved - cost) / cost. Every input comes from this organisation: time two real
screens with and without the system, count duplicates that were removed, take hours from
the calendar. Give a low and a high case and the month in which it breaks even. The first
year is often negative; say so. If a number is missing, write "not measured". Percentages
from other companies' case studies are advertising.

## One source for tokens
`tokens.css` is the source until a design tool or an app needs the same values. Then:

```bash
node scripts/tokens.mjs export tokens.css --out design/     # DTCG 2025.10, one file per theme and brand, plus a resolver
node scripts/tokens.mjs drift tokens.css design/from-figma.json --theme light
node scripts/tokens.mjs css design/light.tokens.json --dark design/dark.tokens.json --out tokens.css
```

- **Figma, Penpot:** import the DTCG files, or export theirs and run `drift`. It needs no
  account. If a Figma connector is available, read the variables with it and save them as
  DTCG first. Decide which side is the truth and write it in memory. Drift is a question
  for the owner, not something to overwrite.
- **Swift, Kotlin, React Native:** feed the same files to Style Dictionary 5
  (`ios-swift`, `compose`, `react-native`). Do not write a converter.
- **Retiring a token:** keep it, add `"$deprecated": "Use action"` and
  `"$extensions": { "io.github.dakazux.axiom": { "supersededBy": "action" } }`.
  `tokens.mjs check <file> --src src` fails while code still uses it. `$deprecated` is
  the standard's; `supersededBy` is ours, other tools ignore it.

## Change without breaking
Semantic versions. Deprecate with a replacement, a codemod and a date. Visual diffs
on every component. A rebrand touches primitives only (`color-system.md`); if it
needs more, the layers leaked.
