# Motion Spec — 7 fields, no field = no effect

EFFECT NAME: [name]
TRIGGER: [hover | scroll | load | click | pointer-move | intersection]
DURATION: [ms]
EASING/SPRING: [cubic-bezier | stiffness/damping/mass]
INTERRUPT: [reverse | finish | snap]
EXIT: [reverse animation | instant | none]
REDUCED-MOTION: [INSTANT | fade 100ms | none]
STAGGER: [none | 40ms | 60ms | 80ms | per-index]

## Timing defaults
| Interaction | Duration | Easing |
|---|---|---|
| Hover | 100–150ms | ease-out |
| Button press | 100ms | ease-out |
| Dropdown open | 150–200ms | ease-out |
| Modal enter | 200–250ms | ease-out |
| Page transition | 300–400ms | ease-in-out |
| Scroll reveal | 400–600ms | ease-out, stagger 40–80ms |

Reduced motion must be instant, not shorter.
