# AI Design Tells: 33 items, 0-100 Tell Score

Lower is better. The score counts recognisable defaults; it does not measure
beauty. A blank page scores 0. That is why `critique.md` comes after it.

## Scoring
- `tell-score.mjs` opens the page in Chromium and reads computed styles, so
  Tailwind, CSS-in-JS and external stylesheets are all seen.
- Each tell found adds its weight once. The sum is capped at 100.
- Nothing subtracts. Earlier versions gave credits for craft, and three lines of
  unused CSS could turn the worst page into a perfect score.
- Without a browser it falls back to text patterns. That mode can block a page
  but never pass one (exit 3).

## Gates
- over 30: HARD BLOCK (exit 31)
- 15-30: REFACTOR (exit 15)
- under 15: PASS (exit 0)

## Weights and detector ids

| Weight | Ids |
|---|---|
| 12 | `violet-gradient` `gradient-text` `card-trio` `neon-dark` `cream-terracotta` |
| 10 | `glow-cta` |
| 8 | `violet-accent` `emoji-icon` `centered-hero` `eyebrow` `uniform-reveal` `vague-headline` |
| 6 | `glass` `soft-shadow` `pill-badge` `accent-word` `bento` `pill-nav` `stock-serif` `italic-serif` `default-face` `staccato-copy` `stat-row` `cursor-follower` |
| 4 | `status-dot` `cream-ground` `pure-black` `single-radius` `numbered-labels` `logo-marquee` `grain-overlay` |

Judged by eye, not by script: 9, 16, 23, 24. The Severity column below is the
original 1-5 impression; the table above is what the script uses.

## Wave 1 (2023–2024)

| # | Tell | Severity | Banned? | Replacement |
|---|---|---|---|---|
| 1 | Violet/indigo gradient (hero, buttons, glow) | 5 | BANNED | Flat color, "dealt palette" |
| 2 | Gradient-filled heading text | 5 | BANNED | Solid ink |
| 3 | Glass panel (backdrop-blur, translucent cards) | 3 | 2+ = warn | Surface one step off ground, opaque |
| 4 | Glowing/gradient "Get started" button | 5 | BANNED | Flat button naming the action |
| 5 | Soft gray shadow under every card | 4 | BANNED | Tone step or no box |
| 6 | Three identical feature cards (icon in rounded square) | 5 | BANNED | Dealt section blueprint |
| 7 | Emoji as icon/bullet | 4 | BANNED | A word, or real imagery |
| 8 | Centered title + subtitle + two buttons + screenshot | 3 | Avoid | Dealt hero |
| 9 | Same typography on every generated page | 3 | Warn | Dealt type system |

## Wave 2 (2025)

| # | Tell | Severity | Banned? | Replacement |
|---|---|---|---|---|
| 10 | Eyebrow/kicker: tiny tracked uppercase above every heading | 4 | BANNED | Fold into heading, or delete |
| 11 | Pill badge above hero ("New", "Beta") | 3 | BANNED | Say it in a supporting line |
| 12 | One word in the heading italic-serif / colored / underlined | 3 | Warn | One face, one color |
| 13 | Bento grid (rounded tiles) for features | 3 | Warn as card row | Composed section; lean into dense tiling |
| 14 | Near-black background + single neon accent + glow | 5 | BANNED | Dealt dark palette, no glow |
| 15 | Floating rounded pill nav + blur | 3 | Warn | Plain bar |
| 16 | Fake dashboard hero (gray bars, donut chart) | 3 | No rule | Real UI fragment, or no visual |
| 17 | Decorative status dot ("Available for work", pulsing "live") | 2 | Lint: bounce | Remove |
| 18 | Fade-and-rise on every section | 3 | No rule | ONE signature motion |
| 19 | Vague headline ("Build the future of work") | 4 | No rule | Specific, brand-owned voice |

## Wave 3 (2025–2026) — "the cure became a tell"

| # | Tell | Severity | Banned? | Replacement |
|---|---|---|---|---|
| 20 | Yellow-cream ground + terracotta/rust/clay accent | 5 | BANNED together; terracotta alone BANNED; cream = WARN | Low-chroma stone, deep ink, photo, or full warm field |
| 21 | High-contrast / soft serif display ("premium" shortcut) | 3 | No rule | Dealt type system — any class, chosen |
| 22 | Massive italic serif headline | 3 | No rule | Dealt |
| 23 | Broadsheet cosplay | 3 | No rule | Dealt |
| 24 | "Use X instead of Y" prescription list itself | — | (meta-tell) | Always derive from subject, never from a product name |
| 25 | Pure black (#000) dark mode | 2 | Warn | Lifted near-black with hue |
| 26 | Single border-radius everywhere | 2 | Warn | Scaled radius tokens |
| 27 | Inter (or system default) on white | 3 | Warn | Serif display + negative tracking OR characterful grotesk |

## Wave 4 (2026)

Added from reading generated pages, not from a survey. Treat as provisional.

| # | Tell | Severity | Banned? | Replacement |
|---|---|---|---|---|
| 28 | Staccato copy: "No X. No Y. Just Z.", "Not a tool. A partner.", "Fast. Simple. Secure." | 3 | Warn | One sentence with a fact in it |
| 29 | 01 / 02 / 03 labels on sections that have no order | 2 | Warn | Number only real sequences |
| 30 | Row of round-number stats ("10k+ users, 99.9%, 24/7") | 3 | Warn | One true number, with its source |
| 31 | Endless logo marquee | 2 | Warn | A still list, or nothing |
| 32 | Dot, ring or spotlight chasing the mouse | 3 | Warn | The system cursor, or a label naming the action ("drag") |
| 33 | Film grain over the whole page | 2 | Warn | Texture on the one thing that is made of it |

32 and 33 come from "make it look premium" lists. One of them alone still passes.

## Waivers
`--waive id:reason` keeps a finding visible but out of the score. For facts the
client owns (a violet logo, a serif wordmark), never for preference.

## Critical insight
Every "use X instead of Y" list becomes the next wave of tells within months.
Banning violet gave us cream and terracotta. AXIOM recommends procedures, not
products: deal a direction, derive it from the subject, look at the result.
