# Contributing

Most useful first. None of the first three needs code.

1. **A false alarm.** A page you can show, the line AXIOM printed, and why it is wrong.
   A rule that blocks good work is worse than a missing rule.
2. **A new tell.** Three unrelated pages that share it, and one good page that has it too
   and should not be punished. Without the counter-example it is taste.
3. **A translation.** `README.<language>.md`, short. The audits read words in English and
   Turkish; patterns for other languages are listed in `honesty-audit.mjs` and
   `tell-score.mjs`.
4. **An effect.** One HTML file without a library: works by touch, survives a wrong
   gesture, has a still version under `prefers-reduced-motion`, and comes with a test in
   `tests/effects.test.mjs`.
5. **A platform.** Figma mapping, the MCP server (`bin/mcp.mjs`), Safari or Firefox.

## Working on it

```bash
npm install
npx playwright install chromium
npm run sync
npm test
```

- Edit `.agents/skills/` only. `.claude/skills/` and the root skill folders are copies.
- A new check needs two tests: a page it must catch and an honest page it must leave alone.
- Limits come from a standard or are called house limits, with the pages they rest on.
- Name your sources in `CREDITS.md`. Do not paste text or code whose licence you have not read.
- No personal data, client names, local paths or invented case studies. A test looks for the first three.
- Write short. Every line of a skill is read by a model on every run.

Pull requests are small and do one thing. If a test is red, say what you tried.
