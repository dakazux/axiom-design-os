# Languages, scripts and places

- `lang` on `<html>` and on foreign passages. It drives hyphenation, quotes, voices
  and case: with `lang="tr"`, `i` uppercases to `İ`.
- Do not use `text-transform: uppercase` on names. In code use
  `toLocaleUpperCase("tr")`.
- Logical properties: `margin-inline-start`, `inset-inline-end`, `text-align: start`.
- In RTL mirror layout, back arrows and progress. Do not mirror clocks, play
  buttons, phone numbers, logos or graphs over time.
- Leave room: German and Finnish run about a third longer than English, short
  labels can double. Buttons grow or wrap; they never cut.
- Arabic, Devanagari and Thai need more leading and no letter-spacing. Chinese,
  Japanese and Korean have no italics; use weight or marks.
- `Intl` for dates, numbers, currency, plurals and sorting. Never join sentences
  from fragments.
- Names have one part or six. Addresses may have no postcode. One field is often best.
- Colours, gestures and humour are local. Ask someone from there; do not guess from
  a table of "colour meanings".
- A language is not a flag. List languages in their own name.

`craft-audit.mjs` mirrors the page and lengthens every word by 35% to see what breaks.
