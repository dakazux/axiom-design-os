# Craft Floor — non-negotiable interaction contract

Distilled from Rauno Freiberg's interfaces (Vercel), Emil Kowalski's
design-engineering (Linear), and WCAG 2.2. A page that fails any line in the
first scan drops to `partial` and the missing item is named explicitly.

## 1. Interaction obligations
- [ ] `<label for="id">` — clicking the label focuses the input
- [ ] Every input is inside a `<form>`; Enter submits
- [ ] Input `type` is correct (`email`, `password`, `search`, `tel`, `number`, `url`)
- [ ] `autocomplete` names the field (`email`, `one-time-code`); never off to block password managers
- [ ] `spellcheck="false"` on codes, names and emails
- [ ] `required` on mandatory fields
- [ ] Input prefix/suffix icons sit inside the input (absolute)
- [ ] Toggles apply instantly
- [ ] A submitted form cannot be sent twice, and the button says what it is doing
- [ ] `user-select: none` on buttons and drag handles, never on text
- [ ] `pointer-events: none` on decorative elements
- [ ] No dead zones in lists — extend padding, not gaps
- [ ] `::selection` styled with brand accent
- [ ] Copy success → inline confirmation
- [ ] Form error → highlight the failing input
- [ ] Optimistic UI updates locally; reverts and notifies on server error

## 2. Focus and keyboard
- [ ] Every interactive element has `:focus-visible`
- [ ] Focus ring meets WCAG 2.2 SC 1.4.11: ≥3:1 contrast
- [ ] Focus ring is ≥2px perimeter equivalent
- [ ] Use `outline`, not border or box-shadow alone
- [ ] Sticky headers set `scroll-padding-top`
- [ ] Tab order matches visual order; no positive `tabindex`
- [ ] `outline: none` banned without a real replacement
- [ ] Focus indicator never removed
- [ ] A focused element is never under a sticky bar (2.4.11)
- [ ] Everything that is dragged can also be done with taps (2.5.7)
- [ ] Targets at least 24x24 CSS px (2.5.8), 44 for thumbs

`access-audit.mjs` walks the page by keyboard and measures these.

## 3. Motion timing

| Interaction | Duration | Easing |
|---|---|---|
| Hover | 100–150ms | ease-out |
| Button press | 100ms | ease-out |
| Dropdown open | 150–200ms | ease-out |
| Modal enter | 200–250ms | ease-out |
| Page transition | 300–400ms | ease-in-out |
| Scroll reveal | 400–600ms | ease-out, stagger 40–80ms |

These are house defaults. A page with its own character takes its numbers from
`motion.mjs` in the effect skill and uses the names everywhere.

## Rule: ONE signature motion
"Fade-and-rise on every section" is a tell. A page has one signature motion.

## Reduced motion
- [ ] `@media (prefers-reduced-motion: reduce)` fallback for every motion
- [ ] Reduced-motion fallback is instant
- [ ] Parallax, autoplay video, and scroll-jacking disabled

## Color and contrast
- [ ] Body text ≥4.5:1
- [ ] Large text ≥3:1
- [ ] UI components and focus indicators ≥3:1
- [ ] Never rely on color alone

## Mobile
Everything in `mobile.md` is part of this floor. `mobile-audit.mjs` measures most of it.

## Consequences
- [ ] Reversible actions happen at once and offer undo
- [ ] Paying, sending, booking: the exact outcome is shown before, a receipt after
- [ ] Deleting names what is lost
- [ ] Empty, loading, partial and error states exist (`states.md`)
- [ ] A changed choice reaches every place that mentions it, also after leaving and coming back;
      a quick second tap does nothing (`states.md`, "After the first answer")
- [ ] Nothing from the "Never" list in `states.md`

## Weight
Data costs people money and the grid energy. `vitals-audit.mjs` measures it.
- [ ] Page under 1MB on a phone; over 2MB fails
- [ ] Fonts under 120KB, images AVIF or WebP at the size shown
- [ ] At most 3 other hosts; every third-party script has an owner and a reason
- [ ] No autoplay video as wallpaper

## Performance floor
- [ ] Total JS ≤170KB gzipped on marketing pages
- [ ] LCP ≤2.5s, INP ≤200ms, CLS ≤0.1. Over 4s, 500ms or 0.25 blocks
- [ ] A lab number is a forecast. After launch read real visits: `vitals-audit.mjs <url> --field`
- [ ] Motion uses `transform` / `opacity`, never layout properties.
