# Typography as a system

The face comes from `directions.md`. This is the machinery under it.

## Scale by register
| Register | Ratio | |
|---|---|---|
| instrumental | 1.2 | dense screens, many levels close together |
| minimal | 1.25 | few levels |
| editorial | 1.333 | text and headings clearly apart |
| cinematic | 1.5 | two or three sizes, a long way apart |

A product may run two scales: 1.2 for interface, 1.333 for reading. The display
size on the first screen may leave the scale. It should look chosen, not computed.
Phones use one ratio step lower for headings, and the same body size (16-18px).

## Measure and leading move together
| Characters per line | Leading |
|---|---|
| 30-40 (phone) | 1.3-1.4 |
| 45-55 | 1.4-1.45 |
| 60-70 | 1.5 |
| 75-80 | 1.55-1.6 |

Aim for 45-75 characters on desktop with `max-width` in `ch` on the text itself.
`ch` is the width of the zero, so 65ch often holds 75 or more letters: count.
Display lines: 0.9-1.1, and check that `Ğ`, `İ`, `Ş` and `ç` do not collide.
These are starting values. Small x-height wants less, light text on dark more.

## Settings
- `font-optical-sizing: auto` is the default. Override only with a written reason.
- `text-wrap: balance` for headings, `pretty` for paragraphs. Then look anyway.
- `font-variant-numeric: tabular-nums` where numbers line up or change.
- `hyphens: auto` needs the right `lang`. Real quotes for the language.
- Track large text in slightly, small capitals out. Never track lowercase text out.

- `text-box: trim-both cap alphabetic` removes the hidden space above and below a line,
  so padding is what you see. Check `Ğ`, `İ`, `Ş`: their marks now stand outside the box.
- `hanging-punctuation: first last` works in Safari only. Elsewhere pull an opening
  quote out with a small negative `text-indent`.
- Large round and slanted letters look indented. Move the headline left by eye, 2-6px.

## One contrast, turned up
Pick the axis that carries the hierarchy: size, weight (300 against 900), width (narrow
against wide) or case. Push that one until it is obvious and leave the others alone.
Three mild contrasts read as indecision. Same face at one weight is fine if size or
space does the work. Outlined text is an effect, not an axis.

## Loading
- WOFF2, self-hosted, subset to the languages used. Two families, 120KB.
- Variable font from three weights up, or if an axis moves. Otherwise static files.
- `latin` files from font packages often lack `ğ ş İ ₺`; those sit in `latin-ext`.
  Load both, or build one subset. The audit names a borrowed font.
- `<link rel="preload" as="font">` needs `crossorigin` and does not work on `file://`.
  The audits serve local files over HTTP; opening the file by hand does not.
- Text: `font-display: swap` plus a fallback with `size-adjust` so nothing jumps.
  Display: `optional` + `preload` if zero shift matters more than first-visit looks.

`craft-audit.mjs` measures characters per line, leading, loading, font weight, and
whether the headline had to borrow letters from another font.
