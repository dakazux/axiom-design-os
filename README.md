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

**Any project, one command.** Copies the skills, pins them, adds a section to
`AGENTS.md`, and installs Playwright. It never overwrites a skill you changed.

```bash
npx github:dakazux/axiom-design-os init
```

`--ci` adds a workflow, `--dry` only shows what would happen, `--no-browser` skips
Playwright.

**Claude Code plugin:**

```
/plugin install axiom-design-os --marketplace dakazux/axiom-design-os
```

**MCP server,** for editors without skills. Example for Claude Code:

```bash
claude mcp add axiom -- npx -y github:dakazux/axiom-design-os mcp
```

**GitHub Action.** Pin it to a commit you have read:

```yaml
- uses: dakazux/axiom-design-os@<commit>
  with:
    page: http://localhost:3000
```

Then ask for a page, or call `/axiom`.

## The profile

`gate` opens the page and reports each row on its own. No average hides a failure.

| Row | Asks |
|---|---|
| tell | does it look generated? |
| hand | does it work for a thumb, at 320px, in landscape? |
| craft | type, language, honesty |
| access | keyboard, focus, names, text spacing (WCAG 2.2) |
| speed | LCP, INP, CLS, page weight on a slow phone |
| motion | frame rate, reduced motion, the motion spec, and whether the signature is big enough to notice |
| colour, code, task, papers | with `--tokens`, `--src`, `--task`, `--strict` |

## Use the scripts alone

```bash
npx github:dakazux/axiom-design-os gate page.html
```

Or from a checkout, with `npm run axiom -- <command>`:

| Command | Does |
|---|---|
| `gate`, `tell`, `mobile`, `craft`, `access`, `vitals`, `motion`, `code` | one audit, or all |
| `access page.html --report acr.md` | draft conformance report, 55 WCAG 2.2 criteria |
| `rehearse task.json a.html b.html` | one task under six conditions, variants compared |
| `deal --register cinematic` | three directions to choose from |
| `color build --seed "#1f6f5c"` | one colour in, a checked token system out |
| `character build --character mechanical` | one character in, durations, curves and a spring out, for CSS and GSAP |
| `tokens export`, `css`, `check`, `drift` | DTCG in and out, retired tokens, Figma drift |
| `memory recall brand.accent` | design decisions: what rests on what |
| `skills inventory`, `lock`, `check` | which agent skills are here, and did they change? |

Tell Score: under 15 passes, 15-30 asks for a refactor, over 30 blocks.

## Example

[`examples/workshop/`](examples/workshop/index.html) is a page an agent built with
these skills from a short brief: a bicycle repair shop whose price list is the
bicycle. Tap the part that hurts: the drawing comes closer, the part fails, and the
price appears beside it.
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
| [camera](.agents/skills/axiom-effect-research/effects/camera.html) | scroll through one large drawing, part by part |
| [headline](.agents/skills/axiom-effect-research/effects/headline.html) | pull a sentence apart, line by line |
| [crossing](.agents/skills/axiom-effect-research/effects/crossing.html) | tap a picture and it travels to the next page, without JavaScript |
| [grains](.agents/skills/axiom-effect-research/effects/grains.html) | plough through a word made of 4,000 grains |
| [sound](.agents/skills/axiom-effect-research/effects/sound.html) | hear a tap, only if asked for |
| [press](.agents/skills/axiom-effect-research/effects/press.html) | feel a button give and spring back |

## Knowledge, loaded only when needed

Colour systems, typography, states and dark patterns, critique, AI and generated
interfaces, languages and RTL, charts, design systems and their maturity, code hygiene,
proof of accessibility, research and simulated walkthroughs, depth, sound and touch. One skill routes to them, so they cost nothing
until a page needs them. `axiom-design-review` is a separate reviewer agent.

## Layout

- `.agents/skills/` is the source. `.claude/skills/` and the three root folders are
  copies; `npm run sync` writes them.
- `agents/` holds the reviewer agent, `bin/` the command line and MCP server,
  `action.yml` the GitHub Action.
- `templates/axiom-starter/` has agent instructions and a CI workflow for your project.
- `tests/` checks the scorers, plays every effect, and scans for personal data.

## What it is not

- Not a guarantee of good design. The score finds known defaults; a dull page can
  score 0. That is why there is a critique step.
- Not a replacement for a real phone. Audits run in Chromium. Safari on iOS is not
  tested by these scripts.
- Not a security certification. The OWASP table is a review aid, and the skill check is
  a static scan plus a lock file. A careful attacker passes a scan.
- Not proof of accessibility. The conformance report stays a draft until a person has
  filled it in.
- Not user research. Rehearsals are conditions, not people.
- Lab speed is not field speed. Real visits need `vitals --field` and a Google API key.
- Not affiliated with OWASP, Awwwards, GSAP or any other project named here.

## Contributing and licence

Edit `.agents/skills/`, run `npm run sync`, then `npm test`. MIT licence. Sources
and inspirations are in [CREDITS.md](CREDITS.md). `.axiom/` holds private project
state and is ignored by git.
