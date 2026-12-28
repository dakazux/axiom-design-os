# AGENTS.md — AXIOM Design Operating System

## Standing rules
- Ship nothing that scores above the Tell threshold.
- A 5-line Design Read is mandatory before any code.
- Tell Score >30 = hard block; 15–30 = refactor; <15 = pass.
- OWASP 2025 A01–A10 table: no empty cells.
- One signature motion per page.
- A picture is a photograph or an honest drawing, never a photograph drawn by code.
- Phone first: built at 390px, Mobile Audit without failures.
- This repository is public: no names, e-mails, local paths or client data.
- No invented case studies, savings or quotes, here or on pages.

## Procedures
- `.agents/skills/axiom/` — main engine (`scripts/gate.mjs` runs every check)
- `.agents/skills/axiom-gatekeeper/` — gate decision, skill trust (`skill-audit.mjs`)
- `.agents/skills/axiom-effect-research/` — motion spec and audit

## Definition of done
Tell Score <15, craft-floor checklist complete, every row of the gate profile clean,
an outside choice between two openings, an outside review that would ship it, an answer
to everything the behaviour look found wrong (`eyes.mjs`), OWASP table filled, and a
memory record written.

## Working on this repository
Edit `.agents/skills/` only, then `npm run sync` and `npm test`.
