# Integration patterns

## Lenis + GSAP ticker sync
```js
const lenis = new Lenis();
gsap.ticker.add((time) => lenis.raf(time * 1000));
gsap.ticker.lagSmoothing(0);
lenis.on('scroll', ScrollTrigger.update);
```
Lenis's RAF must ride GSAP's ticker, not a separate loop. Leave touch scrolling
native (`syncTouch` stays off).

## ScrollTrigger scrub
```js
gsap.to('.panel', {
  x: '-100vw',
  scrollTrigger: { trigger: '.panel', start: 'top center', end: 'bottom center', scrub: 1, pin: true }
});
```

Pinned scenes jump on phones when the toolbar collapses. Use `svh` heights and
`ScrollTrigger.config({ ignoreMobileResize: true })`. Set desktop and phone
variants up separately with `gsap.matchMedia()`, including reduced motion.

## CSS scroll timelines
- Write the finished state as normal CSS, then add the animation inside
  `@media (prefers-reduced-motion: no-preference)` and `@supports`.
- `animation-timeline` goes after the `animation` shorthand, which resets it.
- An ancestor with `overflow: hidden` becomes the scroller; use `overflow: clip`.
- `contain` ranges on a tall section are the pinned part; test in landscape.

## View Transitions
One element per name at any moment. Name the tapped item only, and clear the name
afterwards. Give both snapshots `height: 100%; object-fit: cover` when the ratio
changes. Push history so Back works.

## WebGL on phones
Cap the pixel ratio at 1.5-2, draw only when something changed, stop off screen,
handle `webglcontextlost`, keep real text in the DOM. Dispose geometry, materials,
textures and render targets before a scene swap.

## SPA cleanup
Revert GSAP contexts and kill all ScrollTriggers on unmount.
