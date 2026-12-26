# Memory: decisions as a graph

`node scripts/memory.mjs` keeps `.axiom/memory/graph.jsonl`, append-only, private
to the project (keep `.axiom/` out of git).

```bash
node scripts/memory.mjs add brand.accent --value "oklch(52% 0.13 40)" --why "brick of the workshop wall" --source .axiom/design-read.md:3
node scripts/memory.mjs add component.button --value "solid, square" --why "one action per screen" --on brand.accent
node scripts/memory.mjs recall component.button
```

`--on` names what a decision rests on. Recall shows both directions: what it rests
on, and what a change would affect. Changing something others rest on prints them.

**Entities:** `brand.*` `type.*` `motion.signature` `component.*` `identity.logo`
`project.reference-line` `project.deal` `copy.voice`

**Types:** `Decision` (default), `Correction` (the user rejected something),
`Incident` (a gate forced a change), `Lesson` (learned in a browser),
`Preference` (the user's standing wish).

- Recall an entity before editing it. Record a correction the moment it is made.
- Always give `--why`. A value without a reason gets overturned next week.
- `--source` is the evidence. Without it the record is marked ungrounded.
- Nothing is deleted; a new value replaces the old and history stays.
- No personal data, no client secrets.
