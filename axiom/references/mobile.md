# Mobile: designed for the hand, not shrunk for it

Build at 390px first. Desktop is the wide variant. If the phone version is "the
same sections stacked", the design has not been done yet.

## Compose for one thumb
- One idea per screen. Decide what the first screen says at 390x660, the space
  left once browser bars are showing.
- Frequent actions sit in the bottom half. Rare or destructive ones go up top.
- Break the edge: let one thing bleed or crop on purpose. Equal 20px margins on
  everything is what makes phone pages look templated.
- Change the crop, not just the size. A 16:9 picture becomes 4:5, re-framed.
- Vary the rhythm. A dense screen, then a nearly empty one. Not eight equal bands.
- Display type: set it at 390px by hand, choose the line breaks, then write the
  `clamp()`. Below about 40px a "big" headline has stopped being one.
- Do not hide things behind a menu because they are awkward. Cut them or solve them.

## The device
| Need | Do | Why |
|---|---|---|
| Full-height screen | `min-height: 100svh`; `100dvh` only for overlays | `100vh` hides the bottom under browser bars |
| Fixed bottom UI | `padding-bottom: calc(12px + env(safe-area-inset-bottom))` and `viewport-fit=cover` | home indicator |
| Bottom UI + keyboard | hide it while a field has focus, or follow `visualViewport` | iOS keyboard overlays the page instead of resizing it |
| Inputs | font-size 16px or more, right `type`, `inputmode`, `autocomplete`, `enterkeyhint` | under 16px iOS zooms in |
| Targets | 44x44px, 8px apart; 24px is the legal floor (WCAG 2.5.8) | thumbs |
| Tall letters in a list | the row takes the touch: `pointer-events: none` on what is inside | the lower half of a word chooses the next one |
| Hover styles | inside `@media (hover: hover)` | they stick after a tap |
| Press feedback | `:active`, within 100ms | touch has no hover to announce itself |
| Taps | `touch-action: manipulation`; clear `-webkit-tap-highlight-color` only when `:active` is styled | no delay, no grey flash |
| Inner scrollers | `overscroll-behavior: contain` | page must not move behind |
| Overlays | `<dialog>` with `showModal()` | focus, Esc and inert page for free |
| Zoom | never block it | accessibility |

## Gestures
- Every drag has a tap equivalent (WCAG 2.5.7).
- Declare the axis: `touch-action: pan-y` on things dragged sideways. Without it
  the browser takes the gesture and sends `pointercancel`.
- Follow the finger 1:1 while held. Decide on release from speed first, distance
  second. Resist past the ends.
- Stay out of the outer 24px left and right: that is the system back gesture.
- Opening a sheet or detail view should be undone by Back.

## Weight
Phones are the slow machine. Under 170KB JS gzipped for a marketing page, LCP
image under 150KB with `fetchpriority="high"`, `srcset` with real sizes, video
muted + `playsinline` + poster and never the LCP element.

## Browser support (MDN data 8.1.14, December 2026)
| Feature | Chrome Android | iOS Safari | Firefox Android |
|---|---|---|---|
| `animation-timeline: scroll()/view()` | 115 | 26 | 159 |
| `@starting-style` | 117 | 17.5 | 129 |
| View transitions, same page | 111 | 18 | 144 |
| View transitions, between pages | 126 | 18.2 | 162 |
| `linear()` easing | 113 | 17.2 | 112 |
| `svh` / `dvh` | 108 | 15.4 | 101 |
| Popover | 114 | 17 | 125 |
| `scrollsnapchange` event | 129 | no | no |
| `interpolate-size` | 129 | no | no |
| `navigator.vibrate` | 32 | no | partial |

Wrap the scroll-driven ones in `@supports`. The page underneath must be complete.

## Between phone and desktop
Half a window, a turned tablet, a small laptop: grids with fixed columns break there, at the
width nobody opens. The audit scrolls the page at 640, 768, 900, 1024 and 1180px too.

## Check
`node scripts/mobile-audit.mjs <file|url> --shots .axiom/shots`. It emulates a phone
in Chromium and touches the words of every control to see who answers. It cannot feel iOS
Safari: rubber-banding, the collapsing toolbar and the keyboard need a real iPhone. Say so
when nobody has tried one. To use a page yourself: `look.mjs`.
