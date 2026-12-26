#!/usr/bin/env node
// Sources: .agents/skills and agents. Copies: .claude/ and the root skill folders.
//   node scripts/sync-skills.mjs          write the copies
//   node scripts/sync-skills.mjs --check  exit 1 if a copy differs
import { execFileSync } from "node:child_process";
import { cpSync, readdirSync, readFileSync, rmSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const skills = ["axiom", "axiom-gatekeeper", "axiom-effect-research"];
const list = dir => existsSync(dir) ? readdirSync(dir, { recursive: true, withFileTypes: true }).filter(f => f.isFile()).map(f => join(f.parentPath, f.name).slice(dir.length + 1)).sort() : [];
const check = process.argv.includes("--check");
let stale = 0;
const pairs = [...skills.map(s => [join(root, ".agents/skills", s), [join(root, ".claude/skills", s), join(root, s)]]), [join(root, "agents"), [join(root, ".claude/agents")]]];
for (const [source, copies] of pairs) {
  for (const copy of copies) {
    if (!check) { rmSync(copy, { recursive: true, force: true }); cpSync(source, copy, { recursive: true }); continue; }
    const names = new Set([...list(source), ...list(copy)]);
    for (const name of names) {
      const [a, b] = [join(source, name), join(copy, name)];
      if (!existsSync(a) || !existsSync(b) || !readFileSync(a).equals(readFileSync(b))) { console.error(`differs: ${b.slice(root.length + 1)}`); stale++; }
    }
  }
}
if (stale) { console.error("Run: npm run sync"); process.exit(1); }
execFileSync(process.execPath, [join(root, ".agents/skills/axiom-gatekeeper/scripts/skill-audit.mjs"), check ? "check" : "lock", ".agents/skills"], { cwd: root, stdio: ["ignore", "ignore", "inherit"] });
console.log(check ? "Copies match .agents/skills." : "Copies written.");
