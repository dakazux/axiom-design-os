# Motion Spec

No field, no effect. Write `motion-spec.json` before code; the audit reads it.

```json
{
  "effects": [
    {
      "name": "Booking sheet",
      "signature": true,
      "selector": "#sheet",
      "trigger": "click",
      "triggerSelector": "#open",
      "touch": "tap opens, flick down closes, button closes too",
      "durationMs": 340,
      "easing": "cubic-bezier(0.2, 0.9, 0.25, 1)",
      "interrupt": "a new drag takes over at the current position",
      "exit": "follows the flick, then 340ms down",
      "reducedMotion": "instant",
      "stagger": "none"
    }
  ]
}
```

| Field | Values |
|---|---|
| `trigger` | `load` `click` `hover` `scroll` `intersection` `drag` |
| `triggerSelector` | element to act on, if not `selector` |
| `durationMs` | milliseconds, or `"scrubbed"` when scroll or finger sets the pace |
| `easing` | exactly as in the CSS; `linear` for scrubbed |
| `touch` | what the thumb does. "Same as desktop" is not an answer for hover effects |
| `reducedMotion` | `instant`, or a fade of 100ms at most |

The audit fails on a missing field, on anything but one signature, on a duration
more than 10% off, on a scrubbed effect that runs on the clock, and on an effect
that never appears. Drags driven by script cannot be compared; it asks you to
check those by hand.

With a signature that is scrolled, tapped or dragged, the audit also reports how much of
the phone screen it moves. See `choreography.md` for the rest of what it measures.

## Timing defaults
Generate them from the page's character with `motion.mjs`; this table is the fallback.

| Interaction | Duration | Easing |
|---|---|---|
| Press down / release | 80ms / 300-450ms | ease-out / spring via `linear()` |
| Hover | 100-150ms | ease-out |
| Menu, popover | 150-200ms | ease-out |
| Sheet, modal enter | 250-350ms | fast start, long tail |
| Exit | about 2/3 of enter | ease-in or flick speed |
| View change | 300-400ms | fast start, long tail |

Phones: shorter travel, not shorter time. Reduced motion is instant, not faster.
