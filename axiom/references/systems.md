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

## One source for tokens
`tokens.css` is the source until a design tool or an app needs the same values. Then:

```bash
node scripts/tokens.mjs export tokens.css --out design/     # DTCG 2025.10, one file per theme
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
