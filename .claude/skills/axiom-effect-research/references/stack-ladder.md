# Stack Ladder

| Step | Tool | Job | Cost |
|---|---|---|---|
| 0 | CSS | Press, hover, enter (`@starting-style`), springs (`linear()`), scroll-scrubbed (`animation-timeline`), pinning (`sticky`) | 0 |
| 0.5 | Browser APIs | Shared-element (View Transitions), drags (Pointer Events), one-off tweens (WAAPI) | 0 |
| 1 | Motion / framer-motion | Enter/exit/layout, spring | ~30–50KB |
| 2 | GSAP + ScrollTrigger | Scrubbed scroll, timeline | ~30–70KB |
| 3 | anime.js | Tween, SVG path | ~7–17KB |
| 4 | Lottie | Designer-authored motion | file size |
| 5 | Rive | State machine | ~100–170KB |
| 6 | Three.js / WebGPU | Real 3D | ~150KB+ |

Can CSS express it? Stop at 0. Climb only when a lower step fails.

## Reasons that justify climbing
- GSAP: a scrubbed timeline must also work on iOS below 26, or many parts need one
  shared, reorderable timeline.
- Motion: layout animations inside React where View Transitions cannot reach.
- Raw WebGL: one surface, one shader (`effects/relief.html`). Three.js only when
  there is real geometry.
- Lenis: rarely. It replaces the native scroll that phones already do better, so
  never enable it for touch.

Sizes are approximate; check the built bundle.
