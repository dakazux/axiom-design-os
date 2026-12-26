# Logo Identity System — logo is a system, not a mark

Logo = scalable system core. The system must exist before the mark.

## Process: Five I's
1. **Identify** — one-page brief: purpose, position, competition, strength, audience.
2. **Ideate** — 20+ fast sketches on paper.
3. **Imagine** — vectorize three directions; test each at 16px favicon.
4. **Improve** — scale, spacing, optical balance, mono, reversed, animated.
5. **Implementation** — brand tokens, type pairing, usage rules.

## Mandatory deliverables
- [ ] 16px favicon readability test
- [ ] Monochrome version
- [ ] Reversed (on dark) version
- [ ] Animated variant
- [ ] Brand tokens: one brand ink and one accent; gradient banned
- [ ] Type pairing; logo and type feel like the same family

## Brand token schema
```css
:root {
  --brand-ink:        /* darkest shade of the subject's own colour */;
  --brand-accent:     /* one signal, sampled from a named thing */;
  --brand-ground:     /* from the colour card */;
  --brand-ground-alt: /* one step off the ground */;
  --type-display:     /* from the type search in directions.md */;
  --type-body:        /* text face; may be the same family */;
  --radius-sm:        /* follows the form language below; 0 is a valid scale */;
  --radius-md:        ;
  --radius-lg:        ;
}
```
The values are blank on purpose. Example values get copied into every project
and become the next tell.

## Form language
- Rounded forms → approachability
- Sharp angles → trust / authority
- Choice must trace back to the brief.

## Logo gate
Logo does not ship unless:
- [ ] Tell Score <15
- [ ] Brand tokens written to `.axiom/memory/`
- [ ] Design Read complete

## Anti-patterns
- Gradient mark
- 3D glossy mark
- Monogram in a rounded square
- "N" or "A" starting-letter monogram as the whole idea
- Mark that only works at 200px
- Logo whose type doesn't match the site's type
