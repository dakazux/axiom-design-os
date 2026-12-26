# Effect recipes

Open the files in `effects/` directly in a browser. No dependencies, no build.

| File | Thumb does | Good for | Poor for | JS |
|---|---|---|---|---|
| `collapse.html` | scrolls | a name or title worth seeing huge | titles over one line | none |
| `chapters.html` | scrolls | states of one thing: hours, stages, before/after | unrelated pictures | none |
| `rail.html` | swipes sideways | 4-9 pictures of equal rank | anything people must not miss | none |
| `morph.html` | taps | list to detail, galleries, menus | long pages on both sides | small |
| `sheet.html` | taps, flicks away | detail, filters, booking, index | a first message or a cookie wall | small |
| `deck.html` | throws | choosing, browsing one at a time | comparing | small |
| `scrub.html` | drags | objects, time, ageing, before/after | things without a second side | small |
| `relief.html` | drags, scrolls | surfaces, craft, print, stone, metal | text over 8 letters | WebGL |
| `press.html` | presses | every control | being the signature, except in minimal work | none |

## Making a recipe yours
A recipe used as it comes is a template again. Change at least two:
- **Material:** what moves should be the subject, not a rectangle
- **Direction:** along the subject's own axis (a drawer slides, a page turns)
- **Weight:** heavy things start late and stop slowly, paper overshoots
- **End state:** the last frame should be a layout in its own right

## Building your own
Name a physical behaviour in the subject and list its phases (cloth: lift, lag,
settle). Map the phases to scroll position or drag distance. Build it grey first.
If grey boxes are not satisfying to move, colour will not save it.

## Is the signature big enough
One signature is allowed, so it may not whisper. A small wiggle passes every audit
and is forgotten. Check on a phone screenshot taken mid-gesture:
- It moves something that fills at least a third of the screen, or moves the
  viewpoint itself: the drawing pans, zooms or turns to the part being discussed.
- It follows the thumb while the thumb moves, not only after a tap.
- The visitor's choice leaves a lasting change they can see from arm's length.
- Someone could describe it to a friend in one sentence.
Two of the four at least. If it still feels quiet, enlarge this one; do not add a second.

## Two traps on touch
- With `touch-action: pan-y` the browser may take over a drag and send
  `pointercancel`. That is not a release: restore the value the drag started from.
- A control in the scroll path must not change when a thumb passes over it. Wait
  for 6px of movement along its own axis before following.

## Known limits
- Scroll-driven recipes need iOS 26. Older phones get the still version.
- `relief.html` blurs its height map with canvas `filter`; where that is missing
  the edge is harder, nothing breaks.
- `:active` on iOS needs one touch listener on the page (see `press.html`).
