# Code a stranger can maintain

Follow the project's own conventions first. Where there are none:

## Order of work
Tokens, then semantic HTML with real copy, then layout at 390px, then states, then
behaviour, then motion. Each step works before the next begins: the page reads
without CSS and does its job without the animation.

## Shape
- One component, one file, named after what it is. Styles and test sit beside it.
- Import from the file, not from an `index.ts` that re-exports everything. Barrels slow
  builds and pull unused code into the page.
- Data and decisions in plain functions; components only draw. That is what makes them
  testable.
- Colours, sizes and durations come from tokens. A fixed value needs a reason.
- The third copy becomes a component, not the second.

## HTML before ARIA
`button`, `a`, `dialog`, `details`, `label` bring keyboard and names with them. Add
`role` or `aria-*` only for what HTML cannot say. Wrong ARIA is worse than none.
Tests find things by role and name; `data-testid` only where neither exists.

## Headers, set on the host
`Content-Security-Policy` with `default-src 'self'; frame-ancestors 'none'; base-uri
'self'; object-src 'none'`, `X-Content-Type-Options: nosniff`, `Referrer-Policy:
strict-origin-when-cross-origin`. No inline handlers or style attributes with fixed
values, so the policy can stay strict.

`node scripts/code-audit.mjs <folder>` finds keys, `eval`, unescaped HTML, `any`, forgotten
logs, piles of `!important` and deep nesting. It reads text, not meaning. It is not part
of the Tell Score: messy code and a generated look are different faults.
