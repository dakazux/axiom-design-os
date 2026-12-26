# AXIOM Design Operating System

Design skills for AI coding agents. They stop pages from looking generated, and
they design for the phone first.

Three ideas do the work:

1. **Dealt directions.** Asked to be original, a model gives its second most likely
   answer. AXIOM deals composition, type, colour, material, motion and phone
   navigation from outside the model, then makes the agent justify and build it.
2. **Effects for thumbs.** Nine recipes driven by scroll, swipe, flick and press,
   each one tested with touch input. They need no library.
3. **Gates that measure.** The page is opened in Chromium as a phone and a desktop.
   Tells, contrast, tap targets, line length, page weight, frame rate, reduced motion
   and the motion spec are read from the running page. The result is a profile, not
   one flattering number. Then someone has to look at the screenshots.

## Install

Claude Code plugin:

```
/plugin install axiom-design-os --marketplace dakazux/axiom-design-os
```

Any other agent: copy the three folders in `.agents/skills/` into your project's
skills folder. The gates need Playwright in the project:

```bash
npm install -D playwright && npx playwright install chromium
```

Then ask for a page, or call `/axiom`.

## Use the scripts alone

From a checkout of this repository:

```bash
# everything at once, plus screenshots in .axiom/shots
node .agents/skills/axiom/scripts/gate.mjs https://example.com

# one at a time
node .agents/skills/axiom/scripts/tell-score.mjs page.html
node .agents/skills/axiom/scripts/mobile-audit.mjs page.html
node .agents/skills/axiom-effect-research/scripts/motion-audit.mjs page.html --spec motion-spec.json

node .agents/skills/axiom/scripts/craft-audit.mjs page.html

# three directions to choose from
node .agents/skills/axiom/scripts/deal.mjs --register cinematic

# one colour in, a checked light and dark token system out
node .agents/skills/axiom/scripts/color.mjs build --seed "#1f6f5c" --out tokens.css
node .agents/skills/axiom/scripts/color.mjs lint tokens.css

# design decisions as a graph: what rests on what
node .agents/skills/axiom/scripts/memory.mjs recall brand.accent
```

Tell Score: under 15 passes, 15-30 asks for a refactor, over 30 blocks.

## Example

[`examples/workshop/`](examples/workshop/index.html) is a page an agent built with
these skills from a short brief: a bicycle repair shop whose price list is the
bicycle. Tap the part that hurts, it fails in the drawing, and the price appears.
The shop, address, phone and prices are fictional; bookings stay in the browser.

## Effects

Open these files in a browser, ideally on a phone.

| Recipe | What the thumb does |
|---|---|
| [collapse](.agents/skills/axiom-effect-research/effects/collapse.html) | scroll turns a huge title into the page's bar |
| [chapters](.agents/skills/axiom-effect-research/effects/chapters.html) | scroll wipes a pinned picture to the next one |
| [rail](.agents/skills/axiom-effect-research/effects/rail.html) | swipe through frames with depth inside them |
| [morph](.agents/skills/axiom-effect-research/effects/morph.html) | tap, and the thing becomes the next screen |
| [sheet](.agents/skills/axiom-effect-research/effects/sheet.html) | pull and flick a bottom sheet |
| [deck](.agents/skills/axiom-effect-research/effects/deck.html) | throw cards |
| [scrub](.agents/skills/axiom-effect-research/effects/scrub.html) | turn an object, with inertia |
| [relief](.agents/skills/axiom-effect-research/effects/relief.html) | move the light over a pressed surface (WebGL) |
| [press](.agents/skills/axiom-effect-research/effects/press.html) | feel a button give and spring back |

## Knowledge, loaded only when needed

Colour systems, typography, states and dark patterns, critique, AI and generated
interfaces, languages and RTL, charts, design systems, research and simulated
walkthroughs, depth, sound and touch. One skill routes to them, so they cost nothing
until a page needs them. `axiom-design-review` is a separate reviewer agent.

## Layout

- `.agents/skills/` is the source. `.claude/skills/` and the three root folders are
  copies; `npm run sync` writes them.
- `agents/` holds the reviewer agent.
- `templates/axiom-starter/` has agent instructions and a CI workflow for your project.
- `tests/` checks the scorers, plays every effect, and scans for personal data.

## What it is not

- Not a guarantee of good design. The score finds known defaults; a dull page can
  score 0. That is why there is a critique step.
- Not a replacement for a real phone. Audits run in Chromium. Safari on iOS is not
  tested by these scripts.
- Not a security certification. The OWASP table is a review aid.
- Not affiliated with OWASP, Awwwards, GSAP or any other project named here.

## Contributing and licence

Edit `.agents/skills/`, run `npm run sync`, then `npm test`. MIT licence. Sources
and inspirations are in [CREDITS.md](CREDITS.md). `.axiom/` holds private project
state and is ignored by git.
