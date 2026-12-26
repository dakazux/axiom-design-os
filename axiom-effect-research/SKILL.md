---
name: axiom-effect-research
description: Use when a page needs motion, animation, scroll effects, touch gestures, swipe, bottom sheets, page transitions, WebGL or a "cinematic feel", on phones or desktop; or when existing motion feels cheap, janky or generic. Turns "I feel it but can't describe it" into a spec, starts from tested mobile recipes, and measures the result against the spec in a browser.
---

# AXIOM Effect Research

"Unobserved = unbuilt." An effect is shipped when a browser has shown it doing
what the spec says.

## Order
1. **Reason.** One sentence: what does this motion tell the visitor? If the answer
   is "it feels premium", leave it out.
2. **Input.** Choose what drives it on a phone: thumb scroll, drag, tap. Not hover,
   and rarely the clock. Motion tied to the finger feels expensive; motion that
   plays at people feels like a template.
3. **Recipe.** Pick from `references/effects.md`. Each file in `effects/` works alone
   and is tested with touch. Take the mechanics and restyle everything visible.
4. **Character and score.** `node scripts/motion.mjs build` for durations, curves and
   spring; then list what moves when (`references/choreography.md`).
5. **Spec.** Fill `motion-spec.json` before code (`references/motion-spec.md`).
6. **Stack.** Lowest step that can express it (`references/stack-ladder.md`,
   `references/integration.md`).
7. **Audit.** `node scripts/motion-audit.mjs <file|url> --spec motion-spec.json`
8. **Look.** Screenshot the middle of the motion, not only its ends. A good effect
   is composed at every frame.

Layers, parallax, sound or haptics: `references/depth-and-senses.md`.

## One signature
Exactly one effect per page carries `"signature": true`. Everything else is
support that nobody would mention: feedback under 200ms, panels at the times in
`references/motion-spec.md`, quiet scroll-tied movement. The same fade-and-rise on
each section is not a signature, it is the absence of one.

## Always
- The page is complete without the effect: no script, no support, reduced motion.
- Animate `transform`, `opacity`, `clip-path`. Never layout.
- Loops sleep when nothing changes, off screen and in hidden tabs.
- Everything interruptible. A new touch wins over a running animation.

## Done means
Spec complete, audit without failures, no unexplained `signature-quiet`, exactly one signature, middle frame looked
at. Emulation is not a phone: report iOS Safari as untested unless it was tested.
