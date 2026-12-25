# Design Read — 5 lines, mandatory before any code

KİM İÇİN:        [hedef kitle, tek cümle]
HANGİ DUYGU:     [3 sıfat — ör. "sakin, otoriter, sıcak"]
YOĞUNLUK:        [sinematik | editorial | enstrümantal | minimal]
REFERANS ÇİZGİSİ:[Rauno-craft | Awwwards SOTY | Linear/Vercel | editorial]
KARŞIT REFERANS: [kaçınılacak çizgi — ör. "glassmorphism, mor gradyan"]

## Reference-line defaults (non-negotiable once chosen)

| Reference line | Craft floor | Effect layer | Tell Score target |
|---|---|---|---|
| Rauno-craft | Non-negotiable | CSS-only + micro-interactions | < 10 |
| Linear/Vercel | Non-negotiable | Motion (30–50KB), no scroll-jacking | < 15 |
| Editorial | Non-negotiable | Type-driven, no motion signatures | < 15 |
| Awwwards SOTY | Non-negotiable | GSAP + Lenis + Three.js (if 3D content) | < 20 (cinematic credit allowed) |
| Minimal | Non-negotiable | Hover only, zero scroll choreography | < 10 |

## Anti-reference examples (state at least one)

- "no purple gradient, no glassmorphism"
- "no centered hero with 3 emoji cards"
- "no fade-and-rise on every section"
- "no near-black background + single neon accent + glow"

## Rule
The reference line sets EVERY downstream default. If you cannot fill all five
lines, you are not ready to write code. Ask the user — do not guess.
