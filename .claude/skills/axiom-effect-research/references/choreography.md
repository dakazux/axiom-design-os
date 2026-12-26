# Choreography: many movements, one hand

## 1. Character
Ask what the subject weighs and how it stops. Then:

```bash
node scripts/motion.mjs list
node scripts/motion.mjs build --character mechanical --weight 1.3 --out motion.css --js motion.js
```

Seven characters: calm, cinematic, playful, mechanical, organic, heavy, blunt. Each is a
starting point; `--weight` and the subject make it yours. The result is six durations,
three curves and one spring under names. Components use names only. Reduced motion sets
every one to zero in the same file. `motion.js` carries the same numbers to GSAP or Motion.

Choose from the subject, not from the mood board: a locksmith is mechanical even when the
client says "luxury".

## 2. The score
List every movement in the order a visitor meets it. This is the plan; the numbers go
into `motion-spec.json`.

| When | What moves | Role | Driven by |
|---|---|---|---|
| opening | headline sets, 3 lines | support | load, over by 900ms |
| screen 2-6 | camera through the plan | **signature** | scroll |
| any time | sheet, buttons | feedback | finger |
| the rest | nothing | rest | |

- One lead at a time. While the signature plays, everything else holds still.
- After a loud stretch, a still one. Movement is only seen against rest.
- Entrances overlap; they do not queue. Next starts when the last is about a third done.
- Things that belong together move together. Stagger shows order, so only stagger things
  that have one.

## 3. Moving type
The words must be the reason. "Pull apart" may pull apart; "Welcome" may not.
- By line, broken where a speaker would breathe. By word at most. Never by letter:
  joined forms, `ş`, `ğ`, `İ` and screen readers suffer.
- In place within 900ms, readable without script, and never on scroll for body text.
- A changing weight or width axis re-lays the line on every frame. Move whole lines.

## 4. Telling with scroll
Pinning takes the page out of the reader's hand, so it has to pay.
- At least one new thing per screen of scrolling, and a rest at each of them.
- 3 to 5 stops. Five screens of pinning is the upper end.
- Captions change with the picture and are ordinary text in reading order without it.
- Never slow down, snap or reverse the scroll itself.

## 5. Pointer, on desktop
The pointer already has a job. Change it only to name an action ("drag", "play"), keep
the system cursor visible and fade the label in under 150ms. Dots, rings, spotlights and
magnetic buttons say nothing and do not exist on the phone, where most visitors are.

## What the audit measures
| Finding | Means |
|---|---|
| `signature-quiet` | under 12% of a phone screen moves |
| `dead-scroll` | 1.5 screens of scrolling change nothing (3 blocks) |
| `slow-headline` | headline still arriving after 1s (2.5s blocks) |
| `many-curves`, `many-durations` | more than 4 curves or 6 durations: several hands |
| `default-curve` | `ease`, the value nobody chose |
| `flat-rhythm` | every screen equally full |

The limits are ours, set on about ten pages, not taken from a standard. A warning wants a
reason, not obedience. None of them can tell whether the movement means anything.
