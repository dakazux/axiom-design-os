# Craft Floor — non-negotiable interaction contract

Distilled from Rauno Freiberg's interfaces (Vercel), Emil Kowalski's
design-engineering (Linear), and WCAG 2.2. A page that fails any line in the
first scan drops to `partial` and the missing item is named explicitly.

## 1. Interaction obligations
- [ ] `<label for="id">` — clicking the label focuses the input
- [ ] Every input is inside a `<form>`; Enter submits
- [ ] Input `type` is correct (`email`, `password`, `search`, `tel`, `number`, `url`)
- [ ] `spellcheck="false"` and `autocomplete="off"` where appropriate
- [ ] `required` on mandatory fields
- [ ] Input prefix/suffix icons sit inside the input (absolute)
- [ ] Toggles apply instantly
- [ ] Buttons disable after submit
- [ ] `user-select: none` on interactive elements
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

## 3. Motion timing

| Interaction | Duration | Easing |
|---|---|---|
| Hover | 100–150ms | ease-out |
| Button press | 100ms | ease-out |
| Dropdown open | 150–200ms | ease-out |
| Modal enter | 200–250ms | ease-out |
| Page transition | 300–400ms | ease-in-out |
| Scroll reveal | 400–600ms | ease-out, stagger 40–80ms |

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

## Performance floor
- [ ] Total JS ≤250KB gzipped on marketing pages
- [ ] LCP ≤2.5s on 4G mobile
- [ ] CLS ≤0.1; INP ≤200ms
- [ ] Motion uses `transform` / `opacity`, never layout properties.
