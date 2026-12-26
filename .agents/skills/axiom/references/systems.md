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

## Change without breaking
Semantic versions. Deprecate with a replacement, a codemod and a date. Visual diffs
on every component. A rebrand touches primitives only (`color-system.md`); if it
needs more, the layers leaked.
