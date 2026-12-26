# Depth, sound and touch

## Depth
Depth is a ranking, not a decoration. Three levels are enough:

| Level | Holds | Looks |
|---|---|---|
| front | the one thing being handled | full contrast, sharp, casts on what is below |
| middle | what supports it | normal |
| back | where I am | lower contrast, smaller movement, inert |

- Something comes forward because the person picked it. Closing sends it back the
  same way it came.
- One light direction for the whole page. Nearer moves more, by a few pixels.
- Text never sits on a layer that shows other text through it.
- Reduced motion: no parallax, no zoom, no tilt. Show depth with size and contrast.
  Movement in depth is what makes people ill, so be stricter here than elsewhere.
- Device tilt needs a permission prompt on iOS and is off with reduced motion. Never
  the only way to see something.

CSS Spatial Layout, real depth for headsets, became a First Public Working Draft on
17 December 2026. Do not build on it yet. `transform` with `perspective` is what works.

## More than one sense
Add an optional `senses` object to an effect in `motion-spec.json`:
`{ "see": "row settles", "feel": "8ms tick", "hear": "none", "says": "Saved" }`.

- **See** always carries the full message alone. The others repeat it.
- **Feel:** `navigator.vibrate(8)` on Android after a tap; nothing on iOS Safari.
  For things that land, lock or fail. Not for scrolling.
- **Hear:** `effects/sound.html`. No browser reports a wish for less sound, so it is off
  until someone turns it on. Short, quiet, from the subject's own
  world. Never on load. Remember the choice.
- **Says:** the live region text for screen readers. Often forgotten, needed most.
