# Color: compile it, do not collect it

`node scripts/color.mjs build --seed "<colour>" --out tokens.css` turns one colour
into three layers for light and dark, and proves every pair it promises. When the
page colour and the button colour differ, give both: `--seed` is what people press,
`--ground` tints surfaces, lines and text.

| Layer | Says | Example | Changes in a rebrand |
|---|---|---|---|
| Primitive | what the value is | `--brand-9` | yes, only this |
| Semantic | what it is for | `--action`, `--text-muted` | no |
| Component | where it is used | `--button-background` | no |

Components use component or semantic tokens. A primitive in a component is a bug.

## The 12 steps
1-2 grounds, 3-5 fills, 6-8 lines (8 reaches 3:1 for controls), 9-10 solid and
its hover, 11-12 text (4.5:1 and 7:1). Steps 9 and 10 sit outside the ramp.

## Why OKLCH
HSL lightness is not lightness: at 50% yellow is 0.968 and blue 0.452 on the
OKLab scale. Write tokens in `oklch()`. Hex is fine as an input.

The compiler gives you correct steps, not a palette with character. That comes
from the colour card and the subject (`directions.md`). Use its neutrals and
state colours freely; choose the seed, the ground and the proportions yourself.

## Four faults the lint finds
`node scripts/color.mjs lint tokens.css`
- **Muddy shadow.** Dark yellow turns olive. The hue must move toward orange.
- **Colour-blind collision.** Danger, warning and success must stay apart for
  protan and deutan vision. Separate lightness, then add a word or a shape: colour
  alone never carries a state.
- **Pure black ground.** Hard edges and smearing on OLED. Use 15-18% lightness.
- **Broken ladder.** Steps that reverse or jump.

## Which contrast number
WCAG 2.2 decides: 4.5:1 text, 3:1 large text and controls. EN 301 549 V4.1.1
(September 2026) points at WCAG 2.2. APCA is a useful second opinion, above all
for dark themes: aim for Lc 75 in body text and 60 in larger text. It is **not** a
standard. W3C has not chosen an algorithm for WCAG 3 and took APCA out of the
draft in 2023, so a page cannot "pass" on APCA. The compiler prints Lc values when
the project has `apca-w3`; read its licence before shipping it.
