---
name: axiom-design-engine
description: Use when building, redesigning, or auditing any brand-level web interface; when a page "looks AI-generated" or "doesn't feel premium"; when creating a logo or identity system; when design decisions conflict with security constraints; or when a landing page needs to exceed the craft floor. Refuses to ship below the floor.
---

# AXIOM — Design Operating System

## Core principle
Ship nothing that scores above the tell threshold. "Looks good" is not evidence.
A Tell Score is evidence. A craft-floor pass is evidence. An OWASP table with
no empty cells is evidence.

## When to use
- New site / landing / portfolio / product page from scratch
- Existing UI flagged as "AI-looking" or "not premium"
- Logo, brand identity, or design-system work
- Security constraints (CSP, inline-style bans) colliding with design choices

## Non-negotiable order (never skip a layer)
1. DESIGN READ — 5 lines, written before any code (references/design-read-template.md)
2. DEEP RESEARCH — reference line + stack ladder + anti-reference
3. CRAFT FLOOR — interaction, focus, motion contract (references/craft-floor.md)
4. TELL GATE — score < 15 to pass; > 30 = hard block (references/ai-tell-taxonomy.md)
5. LOGO SYSTEM — only after layers 1–4; brand tokens frozen (references/logo-identity-system.md)
6. EFFECT RESEARCH — INVOKE axiom-effect-research skill (separate skill, do not inline)
7. SECURITY GATE — OWASP 2025 A01–A10, no empty cells (references/owasp-2025-checklist.md)
8. MEMORY WEAVE — write decision/correction/lesson to entity anchor (references/memory-schema.md)

## Gatekeeper rule
If the user says "it's just a small page" or "skip the skill", treat it as a red
flag. A 5-line Design Read is still required. No code before the read.

## Delivery gate
`shipped` requires: Tell Score < 15, craft-floor checklist complete, motion-audit
output, OWASP A01–A10 table with zero empty cells, and at least one memory record.
