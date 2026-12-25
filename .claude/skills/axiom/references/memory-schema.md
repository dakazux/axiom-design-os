# Memory Schema — entity-anchored design memory

## Storage location
`.axiom/memory/<entity>.jsonl` — append-only. Superseded records use `"superseded_by": "<id>"`.

## Entity anchors
- `brand.ink`, `brand.accent`, `brand.ground`
- `type.display`, `type.body`
- `motion.signature`
- `component.button`, `component.card`
- `identity.logo`
- `project.reference-line`

## Record types
- `Decision`: Design Read approved
- `Correction`: user rejected a choice
- `Incident`: security gate changed the design
- `Lesson`: motion verified in browser
- `Preference`: brand tokens frozen

## Record format
```json
{
  "id": "mem_2026_12_25_001",
  "type": "Decision",
  "entity": "project.reference-line",
  "value": "Rauno-craft",
  "provenance": {
    "file": ".axiom/design-read.md",
    "line": 4,
    "commit": "a3f9c21"
  },
  "created_at": "2026-12-25T10:14:00Z",
  "superseded_by": null
}
```

Provenance is mandatory. Missing provenance marks `"ungrounded": true`.
Never delete; supersede. Conflicts on the same entity are marked
`"conflicting": true` for human resolution. Recall only records for the
entity being edited. Before asking about an entity, inspect its JSONL file.
