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
| `relief.html` | drags, scrolls | surfaces, craft, print, stone, metal; feed it a scan or photograph of the real one | text over 8 letters, a surface made up by code: it reads as a bevel filter | WebGL |
| `camera.html` | scrolls | one drawing with parts worth visiting: a plan, machine, map, section | subjects without a drawing | none |
| `headline.html` | scrolls | a sentence that is the idea | long titles, tools people open daily | none |
| `crossing.html` | taps a link | lists whose items have their own page | different origins | none |
| `grains.html` | ploughs, scrolls | salt, seeds, votes, readings | anything not made of many | small |
| `sound.html` | taps | tools used without looking | being the signature | small |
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
Two of the four at least. The audit measures the first one: with `"signature": true` in the
spec it prints how much of a phone screen moves, and warns under 12%. For comparison:
`camera` 100%, `relief` 70%, `collapse` 55%, `deck` 27%. The repair shop in `examples/`
went from 5% (a part wobbles) to about 40% (the drawing comes closer, then it wobbles). If it still feels quiet, enlarge this one; do not add a second.

## When the view comes closer
Two outside reviewers liked the close-up and still preferred the old page for use. What
was missing:
- The next part stays within reach and has a name ("Saddle >"), and one word goes back to
  the whole.
- Frame the part itself, not its marker, and choose the zoom from its size.
- Text stands on its own ground from the first frame. No line may cross the price mid-move.
- The camera arrives first, then the part acts. Both at once and neither is seen.

## Three traps on touch
- With `touch-action: pan-y` the browser may take over a drag and send
  `pointercancel`. That is not a release: restore the value the drag started from.
- A control in the scroll path must not change when a thumb passes over it. Wait
  for 6px of movement along its own axis before following.
- Big letters reach out of their row. On one winning page a finger on the lower half of a word
  chose the word below, for six of seven. Let the row take the touch (`pointer-events: none` on
  what is inside it); the phone audit checks it as `wrong-target`.

## Known limits
- `crossing.html` needs iOS 18.2; before that the link simply opens.
- Scroll-driven recipes need iOS 26. Older phones get the still version.
- `relief.html` blurs its height map with canvas `filter`; where that is missing
  the edge is harder, nothing breaks.
- `:active` on iOS needs one touch listener on the page (see `press.html`).
