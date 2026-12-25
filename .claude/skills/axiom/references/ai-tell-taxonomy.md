# AI Design Tells — 27 items, 0–100 Tell Score

Lower is better. 0 = human-made (A), 77 = textbook AI slop (F).
A single page can drop from 77 to 0 by changing only design choices —
content and structure stay fixed. This is the proof that tells are
countable, not a "vibe".

## Scoring
- Each tell has a weight (1–5). Sum of triggered tells = raw score.
- Raw score is capped at 100.
- Craft credits (bottom section) subtract from the score.
- Final score = max(0, raw − credits).

## Gates
- >30 → HARD BLOCK. Do not ship. Mark "AI default".
- 15–30 → WARN + mandatory refactor. Close color, type, layout tells one by one.
- <15 → PASS. Ship with craft credit noted.

## Wave 1 (2023–2024)

| # | Tell | Weight | Banned? | Replacement |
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

| # | Tell | Weight | Banned? | Replacement |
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

| # | Tell | Weight | Banned? | Replacement |
|---|---|---|---|---|
| 20 | Yellow-cream ground + terracotta/rust/clay accent | 5 | BANNED together; terracotta alone BANNED; cream = WARN | Low-chroma stone, deep ink, photo, or full warm field |
| 21 | High-contrast / soft serif display ("premium" shortcut) | 3 | No rule | Dealt type system — any class, chosen |
| 22 | Massive italic serif headline | 3 | No rule | Dealt |
| 23 | Broadsheet cosplay | 3 | No rule | Dealt |
| 24 | "Use X instead of Y" prescription list itself | — | (meta-tell) | Always derive from subject, never from a product name |
| 25 | Pure black (#000) dark mode | 2 | Warn | Lifted near-black with hue |
| 26 | Single border-radius everywhere | 2 | Warn | Scaled radius tokens |
| 27 | Inter (or system default) on white | 3 | Warn | Serif display + negative tracking OR characterful grotesk |

## Craft credits (subtract from score)

| Credit | Value | Evidence |
|---|---|---|
| Original type system (display + body pairing, negative tracking) | −8 | Font files + scale in CSS |
| Editorial grid (asymmetric, columned, not broadsheet) | −6 | Grid definition in CSS |
| Designed micro-states (empty, loading, error, success) | −8 | 4 state files/screens |
| Specific brand voice (not "build the future of work") | −5 | Copy samples |
| Hairline rules + scaled radius tokens + layered surfaces | −4 | Token file |
| ONE signature motion (not repeated per section) | −6 | Motion spec doc |
| Real imagery (not stock, not AI-generated) | −5 | Asset provenance |

## Measurement procedure
- Build-time: `node scripts/tell-score.mjs build/index.html` (exit code = score)
- Live-site: `node scripts/motion-audit.mjs --url https://... --audit-tells`
- CI gate: exit code >30 fails the build; 15–30 exits with warning; <15 passes.

## Critical insight
Every "use X instead of Y" list becomes the next wave of tells within months.
AXIOM recommends procedures, not products: "derive from the subject,
pull from a library" — never "use font Z".
