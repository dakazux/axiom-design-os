---
name: axiom-effect-research
description: Use when a page needs motion, animation, scroll effects, hover choreography, or "cinematic feel". Turns "I feel it but can't describe it" into an auditable motion spec. Separate from the main axiom-design-engine — invoked by that engine OR directly by the user. Refuses to ship an effect whose browser-measured behavior drifts from its spec.
---

# AXIOM Effect Research

## Core principle
"Unobserved = unbuilt." An effect that exists only in a spec is not shipped.
An effect measured in a browser and matching its spec is shipped.

## Non-negotiable sequence
1. MOTION SPEC — 7 fields, written before code (references/motion-spec.md)
2. STACK LADDER — choose the lowest step (references/stack-ladder.md)
3. INTEGRATION — Lenis+GSAP sync, ScrollTrigger, Three.js dispose (references/integration.md)
4. BROWSER AUDIT — measured vs spec, FPS, reduced-motion (scripts/motion-audit.mjs)
5. SIGNATURE DISCIPLINE — exactly one signature motion per page

## Motion spec fields
TRIGGER | DURATION | EASING/SPRING | INTERRUPT | EXIT | REDUCED-MOTION | STAGGER
No field = no effect. Do not write code until all 7 are filled.

## Delivery gate
An effect ships only when all 7 spec fields are filled, the stack step is justified,
browser audit is clean (FPS >=50, reduced motion instant, compositor-only),
and signature motion count = 1.
