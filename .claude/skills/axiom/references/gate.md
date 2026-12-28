# Every rule of the gate: what it sees, and the usual way out

One row per id. `grep "contrast" references/gate.md` answers most questions, and there is
nothing more to learn from the source: two builders opened scripts 6 and 24 times, all to find
the numbers on this page.

A number is where the script starts to look, not where the problem starts. Making a 15px label
16px removes the line and leaves the label.

**While you fix**, run only the script whose row failed. The whole gate once at the end.

## Commands
`$AXIOM/scripts/`, all with `node`. Every page can be a file or a URL.

| Command | For |
|---|---|
| `look.mjs <page>` | what can be touched; with `--do "tap Reserve; fill Name = Ada; swipe up 400"` uses the page and puts every step on one picture. Also `double`, `leave` (to another page and back), `later 30` (days), `zoom 200`, `size 320x568`, `copied`; `--out none` for words only |
| `gate.mjs <page> --spec s.json --tokens t.css` | everything below in one run; more: `--src`, `--task`, `--budget page=600,script=80`, `--waive id:"reason"`, `--strict` |
| `eyes.mjs openings / review / behaviour / second / check` | the looks of people who did not build it |
| `tell-score.mjs` `mobile-audit.mjs` `craft-audit.mjs` `access-audit.mjs` `honesty-audit.mjs` `vitals-audit.mjs` | one row of the profile alone |
| `code-audit.mjs <folder>`, `color.mjs lint t.css` | the same, for `--src` and `--tokens` |
| `rehearse.mjs task.json <page>` | the main task under seven conditions |
| `listen.mjs <page>` | the page as a screen reader tells it |
| `color.mjs build --seed "#1f6f5c"`, `deal.mjs`, `tokens.mjs`, `memory.mjs` | making things, not checking them |
| `motion.mjs build`, `motion-audit.mjs <page> --spec s.json` | in `axiom-effect-research/scripts/` |

## tell: the sum must stay under 15
Desktop, computed styles. Each id counts once. What to do instead: `ai-tell-taxonomy.md`.

| Id | Weight | It sees |
|---|---|---|
| `violet-gradient` | 12 | a gradient with a violet or indigo stop |
| `violet-accent` | 8 | a button in that colour |
| `gradient-text` | 12 | a gradient clipped to letters |
| `glass` | 6 | a blurred backdrop on anything but header, nav, dialog |
| `glow-cta` | 10 | a button with a gradient, or a coloured shadow of 12px blur and more |
| `soft-shadow` | 6 | a pale grey shadow, 8px blur and more, on something wider than 120px; dialogs may |
| `card-trio` | 12 | 3, 6 or 9 equal blocks in threes, each with an icon or each a rounded box |
| `emoji-icon` | 8 | any emoji outside `code` and `[data-user-content]` |
| `centered-hero` | 8 | a centred h1 with a button under it |
| `eyebrow` | 8 | a tracked line of capitals, 15px or smaller, right above a heading |
| `pill-badge` | 6 | a fully round label right above the h1 |
| `accent-word` | 6 | part of an h1 or h2 in another colour, face, slant or underline |
| `bento` | 6 | a grid of 4 and more tiles, all rounded 12px and more, in several widths |
| `neon-dark` | 12 | a near-black ground with one bright accent |
| `pill-nav` | 6 | a floating, round, blurred bar |
| `status-dot` | 4 | something of 14px or less that pulses forever, or "available for work" |
| `uniform-reveal` | 8 | 4 and more parts waiting transparent with the same offset |
| `vague-headline` | 8 | "future of", "unlock", "elevate", "seamless" and their like in the h1 |
| `cream-terracotta` | 12 | a warm off-white ground with a clay accent |
| `cream-ground` | 4 | a warm off-white ground |
| `stock-serif` | 6 | h1 in Fraunces, Playfair, Instrument, DM Serif, Cormorant, Lora, Newsreader, Garamond, Baskerville, Crimson, Recoleta |
| `italic-serif` | 6 | an italic serif h1 of 48px and more |
| `pure-black` | 4 | a page on `#000` |
| `single-radius` | 4 | 8 and more boxes, all with one radius |
| `default-face` | 6 | h1 in Inter, Geist, Space Grotesk, Manrope, Poppins, Outfit, DM Sans, Jakarta, Sora, Syne, Montserrat, Roboto, Arial, Helvetica or the system face |
| `staccato-copy` | 6 | "No X. No Y.", "Not a tool. A partner.", "Fast. Simple. Secure." |
| `numbered-labels` | 4 | 3 and more texts that are only 01, 02, 03 |
| `stat-row` | 6 | 3 and more figures with +, %, k, x or /7 side by side |
| `logo-marquee` | 4 | an endless strip wider than the window |
| `cursor-follower` | 6 | something wordless that stays under the mouse |
| `grain-overlay` | 4 | a layer of noise as large as the page |

## hand: a phone in one hand
390x844 and 390x664, then 320, 360, 430, landscape, and windows of 1180, 1024, 900, 768 and 640.
Dialogs and popovers are opened and checked too.

| Id | | It wants | Way out |
|---|---|---|---|
| `viewport-meta` | fail | `width=device-width, initial-scale=1` | |
| `zoom-blocked` | fail | no `user-scalable=no`, no `maximum-scale=1` | delete it |
| `wrong-target` | fail | a finger on a word gets that word | tall letters in low rows: `pointer-events: none` on what is inside the row, or a higher row |
| `covered-control` | warn | nothing lies over a control | `pointer-events: none` on the layer |
| `target-under-24px` | fail | 24x24, or 24px to the next one | padding |
| `target-under-44px` | warn | 44x44 for thumbs; links in running text are free | padding |
| `ios-focus-zoom` | fail | fields at 16px and more | |
| `field-without-label` | fail | a `<label>` or `aria-label` | |
| `wrong-keyboard` | warn | `type` or `inputmode` for mail, phone, amounts, codes | |
| `horizontal-overflow` `landscape-overflow` | fail | no sideways scrolling at any of the sizes | `min-width: 0` in grids, `max-width: 100%`, `overflow-wrap` |
| `text-overlap` | fail | no words on words | at 320px too |
| `text-cut` | warn | no words cut by a box | fine if the crop is meant |
| `safe-area` | fail | a bar at the bottom pads with `env(safe-area-inset-bottom)` | |
| `viewport-fit` | warn | `viewport-fit=cover` next to it | |
| `100vh` | warn | `100svh` or `100dvh` | |
| `sticky-hover` | warn | `:hover` only inside `@media (hover: hover)` | |
| `hidden-by-browser-bars` | warn | nothing that says what this is disappears at 664px of height | |
| `contrast` | fail | 4.5:1; 3:1 from 24px, or 18.66px bold | |
| `contrast-by-eye` | warn | transparent letters, drawn by something else | look at the picture |
| `text-under-12px` | warn | 12px and more | |
| `unreadable-css` | warn | a stylesheet from another host could not be read | host it yourself |

## craft: type and language

| Id | | It wants |
|---|---|---|
| `line-too-long` `line-too-short` | warn | 26 to 82 characters, better 45-75 (`max-width` in `ch` on the text) |
| `leading-tight` `leading-loose` | warn | about 1.3 at 30 characters, 1.5 at 65; the line names a value to try |
| `optical-size-off` | warn | no `font-optical-sizing: none` |
| `font-display` | warn | `swap`, or `optional` with preload |
| `missing-glyphs` | fail | the first h1, h2 and p come from one font: load `latin-ext`, or add the letters to the subset |
| `lang-missing` | fail | `<html lang>` |
| `rtl-overflow` | warn | still fits when mirrored: `margin-inline`, `inset-inline`, not left and right |
| `long-text-overflow` `long-text-clipped` | warn | still fits when words are 35% longer |

## access: keyboard, names, WCAG 2.2

| Id | | It wants |
|---|---|---|
| `control-without-name` | fail | words, `aria-label` or an `alt` in every link and button |
| `image-without-alt` | fail | `alt`, empty for decoration |
| `no-title` | fail | a `<title>` |
| `no-h1` `heading-skips` `no-main` | warn | one h1, no jump from h2 to h4, a `<main>` |
| `broken-reference` | fail | every `for` and `aria-labelledby` points at something |
| `mouse-only` | fail | a real `<button>`, or `tabindex="0"` and keys |
| `keyboard-trap` | fail | Tab gets out of everything |
| `focus-not-visible` | fail | something changes on `:focus-visible`; an outline of 2px does |
| `focus-obscured` | fail | what has focus is not under a bar: `scroll-padding` |
| `focus-half-covered` | warn | nor half under it |
| `drag-only` | warn | the same with a tap, for everything that is dragged |
| `autoplay` | warn | a pause button |
| `spacing-cuts-text` | fail | room for letters spaced 0.12em and lines at 1.5: `min-height`, not `height` |
| `review-contradicted` | fail | a signed "Supports" that a measurement denies |
| `axe-...` | both | only if the project has `axe-core` |

## honest: nothing false, nothing that traps
What to do instead, and which law it touches: `honesty.md`.
`resetting-timer`, `invented-number`, `preselected-consent`, `preselected-extra`, `no-refusal`,
`confirmshaming` and `back-trap` fail. `pressure-claim`, `dearer-default`, `quiet-refusal`,
`hidden-renewal`, `exit-popup`, `unnamed-assistant` and `dead-contact` (a number or address
nobody can reach) warn.

## colour: the token file

| Id | | It wants |
|---|---|---|
| `no-colours` | fail | at least one literal colour token |
| `not-oklch` | warn | values written as `oklch()` |
| `muddy-shadow` | warn | dark steps of yellow turn towards orange; the line names a hue |
| `pure-black-ground` | warn | dark grounds at 15-18% lightness |
| `colour-blind-collision` | fail | danger, success and warning 0.1 apart for colour-blind eyes: separate their lightness |
| `ladder-reverses` | fail | numbered steps go one way |
| `ladder-jumps` | warn | and in similar strides |

## code: with `--src`
`secret`, `eval` and `debugger` fail. `raw-html`, `console`, `any`, `ts-ignore`, `message-origin`,
`long-file` (500 lines), `deep-nesting` (five branches), `important` (more than 5) and
`inline-style` (more than 8 fixed ones) warn. Checked and right: `axiom-ok: reason` on that line.

## speed: slow 4G, a processor four times slower

| Id | | It wants |
|---|---|---|
| `lab-lcp` | warn, fail | 2.5s; over 4s fails. Preload the picture or font it names |
| `lab-inp` | warn, fail | 200ms; over 500 fails |
| `lab-cls` | warn, fail | 0.1; over 0.25 fails. `width` and `height` on pictures, `size-adjust` on the fallback |
| `main-thread-busy` | warn | under 600ms of blocking script |
| `page-weight` | warn, fail | 1.5MB; over 2MB fails |
| `script-weight` `font-weight` `image-weight` | warn | 170KB, 120KB, 1MB |
| `image-format` | warn | AVIF or WebP from 100KB |
| `third-parties` | warn | at most 3 other hosts |
| `page-budget` `script-budget` `font-budget` `image-budget` | fail | what you promised with `--budget` |
| `field-lcp` `field-inp` `field-cls` `lab-field-gap` | with `--field` | the same limits for real visits; believe those |

## motion: does it do what the spec says

| Id | | It wants |
|---|---|---|
| `script-error` | fail | no error while the page opens and scrolls |
| `scroll-blocked` | fail | a swipe moves the page |
| `fps` | fail | 50 frames a second on a slowed phone |
| `fps-no-gpu` `fps-unmeasurable` | warn | this machine cannot tell; try a phone |
| `layout-animation` | fail | only `transform`, `opacity`, `clip-path`, colours |
| `infinite-loop` | warn | loops stop, or have a pause |
| `reduced-motion` | fail | nothing travels under `prefers-reduced-motion` |
| `reduced-motion-hides-content` `hidden-without-js` | fail | everything readable without motion, and without script |
| `dead-scroll` | warn, fail | something new every 1.5 screens; 3 empty ones fail |
| `slow-headline` | warn, fail | headline in place within 1s; 2.5s fails |
| `many-curves` `many-durations` `default-curve` | warn | 4 curves, 6 durations, never plain `ease` (`motion.mjs`) |
| `signature-quiet` | warn | the signature moves 12% of a phone screen and more |
| `flat-rhythm` | warn | one screen clearly fuller or emptier than the rest |
| `signature-count` | fail | exactly one `"signature": true` |
| `spec-incomplete` | fail | every field: name, selector, trigger, durationMs, easing, interrupt, exit, reducedMotion, stagger, touch |
| `spec-missing-element` `spec-trigger` | fail | the selector exists and can be tapped |
| `spec-not-observed` | fail | it moves when its trigger comes |
| `spec-drift` | fail, warn | duration within 10%, `scrubbed` really scrubbed; another easing warns |
| `spec-by-hand` | warn | driven by script: try it and write down what you saw |

## task: with `--task`
`{ "goal": "", "steps": [{ "tap": "Reserve" }, { "fill": { "Name": "Ada" } }, { "see": "Kept for you" }] }`,
optional `clock` and `timezone`. Thumb, slow phone, 320px, keyboard, roles and names only, reduced
motion, in a hurry: all seven must finish. STUCK names the step. `hasty` taps everything twice, then
leaves with the form filled in and comes back; it warns when the second tap would take something
else, or when the words no longer fit the fields. Ways out: `states.md`, "After the first answer".
Let the task choose something that is not the default: a choice that gets lost shows only then.

## papers and eyes: with `--strict`

| Row | It wants |
|---|---|
| papers | `.axiom/design-read.md` with five filled lines, `.axiom/owasp.md` with A01-A10 and no empty cell, one record from `memory.mjs add`, `--spec` |
| openings | two first screens that differ, and somebody else's choice with a reason |
| review | 11 of 16, nothing at 0, Idea and Type at 2, a moment worth telling, the desktop judged, three weak places in full |
| machine-made | "no". One "a little" or "yes" asks a second person (`eyes.mjs second`). The same part named twice closes the gate, or two plain "yes". Two different things stay as warnings |
| behaviour | all eight walks told, and every "wrong" finding answered with `--fixed` or `--kept` |

Three reviews at most. A page changed after a passing review stays passed, with a line for the user.
