# AXIOM Design Operating System

AXIOM is a portable design and quality-gate skill package for AI-assisted
web projects. It combines a Design Read, craft-floor review, Tell Score,
security checklist, independent effect research, and entity-anchored memory.

## Quick start

Project-level Claude skills are stored in `.claude/skills/`. Portable and
canonical agent skills are stored in `.agents/skills/`. Sync the Claude mirror
from the repository root:

```powershell
.\sync-skills.ps1
```

Run the Tell Score gate:

```bash
node .claude/skills/axiom/scripts/tell-score.mjs build/index.html
```

`0–14` passes, `15–30` warns/refactors, and scores above `30` hard-block.

## Repository layout

- `.agents/skills/` — canonical Agent Skills packages
- `.claude/skills/` — Claude mirror
- `axiom/` — portable root package
- `examples/` — design-score demonstrations
- `templates/axiom-starter/` — starter instruction package
- `.github/workflows/axiom.yml` — CI gate example
- `AGENTS.md`, `CLAUDE.md`, `GEMINI.md` — agent instructions

## Examples

The demo pair illustrates that different design choices can produce different
Tell Scores for otherwise similar pages. Run both and inspect the scores:

```bash
node .claude/skills/axiom/scripts/tell-score.mjs examples/bad.html
node .claude/skills/axiom/scripts/tell-score.mjs examples/good.html
```

These demos are not a benchmark, and exact scores can change as predicates
and taxonomy coverage evolve. Treat the result as an input to review, not
as a universal proof of quality.

In the current checkout, `examples/bad.html` scores 18 and exits as a
refactor warning, while `examples/good.html` scores 0 and passes. The
repository's intended >30 hard-block demonstration and the 27-tell coverage
are not yet fully aligned; a 40+ hard-block target should not be presented
as a verified current result.

## What AXIOM is not

- Not a guarantee of “good design” — it filters AI-default patterns; taste
  is still yours.
- Not a security certification. The OWASP checklist is a review aid, not a
  compliance audit. For legal or regulatory compliance, consult a professional.
- Not affiliated with or endorsed by OWASP, Awwwards, GSAP, or any referenced
  project.

## Sharing

AXIOM's code and skill text are intended for sharing under the MIT license.
Project memory under `.axiom/memory/` may contain private decisions or brand
tokens and is excluded from version control. See [CREDITS.md](CREDITS.md).
