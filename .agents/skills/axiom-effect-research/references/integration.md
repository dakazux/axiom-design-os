# Integration patterns

## Lenis + GSAP ticker sync
```js
const lenis = new Lenis();
gsap.ticker.add((time) => lenis.raf(time * 1000));
gsap.ticker.lagSmoothing(0);
lenis.on('scroll', ScrollTrigger.update);
```
Lenis's RAF must ride GSAP's ticker, not a separate loop.

## ScrollTrigger scrub
```js
gsap.to('.panel', {
  x: '-100vw',
  scrollTrigger: { trigger: '.panel', start: 'top center', end: 'bottom center', scrub: 1, pin: true }
});
```

## Three.js dispose
Dispose geometry and materials before scene swap.

## SPA cleanup
Revert GSAP contexts and kill all ScrollTriggers on unmount.
