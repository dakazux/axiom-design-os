#!/usr/bin/env node
// AXIOM command line.
//
//   npx github:dakazux/axiom-design-os init [--ci] [--no-browser] [--dry] [--force]
//   npx github:dakazux/axiom-design-os gate <page> [gate options]
//   npx github:dakazux/axiom-design-os <script> ...    tell, mobile, craft, access,
//        honesty, vitals, motion, character, code, color, tokens, deal, memory, rehearse,
//        listen, look, eyes, skills
//   npx github:dakazux/axiom-design-os mcp             MCP server on stdio
import { spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), ".."), source = join(root, ".agents/skills");
const [command, ...rest] = process.argv.slice(2);
const S = "axiom/scripts/", SCRIPTS = { gate: `${S}gate.mjs`, tell: `${S}tell-score.mjs`, mobile: `${S}mobile-audit.mjs`, craft: `${S}craft-audit.mjs`, access: `${S}access-audit.mjs`, honesty: `${S}honesty-audit.mjs`, vitals: `${S}vitals-audit.mjs`, code: `${S}code-audit.mjs`, color: `${S}color.mjs`, tokens: `${S}tokens.mjs`, deal: `${S}deal.mjs`, memory: `${S}memory.mjs`, rehearse: `${S}rehearse.mjs`, listen: `${S}listen.mjs`, look: `${S}look.mjs`, eyes: `${S}eyes.mjs`, motion: "axiom-effect-research/scripts/motion-audit.mjs", character: "axiom-effect-research/scripts/motion.mjs", skills: "axiom-gatekeeper/scripts/skill-audit.mjs" };

if (command === "init") {
  const has = f => rest.includes(f), dry = has("--dry"), did = [], left = [];
  const audit = join(source, SCRIPTS.skills);
  const { read } = await import(audit.startsWith("/") ? audit : `file:///${audit.replaceAll("\\", "/")}`);
  // Never overwrite a skill someone has changed, unless told to.
  for (const base of [".agents/skills", ".claude/skills"]) for (const name of ["axiom", "axiom-gatekeeper", "axiom-effect-research"]) {
    const from = join(source, name), to = join(base, name);
    if (existsSync(to)) { if (read(to).sha256 === read(from).sha256) continue; if (!has("--force")) { left.push(`${to} differs from this version; --force replaces it`); continue; } }
    if (!dry) cpSync(from, to, { recursive: true });
    did.push(to);
  }
  const guide = existsSync("AGENTS.md") ? readFileSync("AGENTS.md", "utf8") : "";
  if (!guide.includes("axiom-gatekeeper")) { if (!dry) writeFileSync("AGENTS.md", `${guide}${guide ? "\n" : ""}## Design (AXIOM)\nBefore any interface work, use the \`axiom-gatekeeper\` skill. Phone first, one\nsignature motion, and \`node .agents/skills/axiom/scripts/gate.mjs <page>\` before done.\nAfter installing or updating a skill: \`node .agents/skills/axiom-gatekeeper/scripts/skill-audit.mjs check\`.\n`); did.push("AGENTS.md"); }
  const ignore = existsSync(".gitignore") ? readFileSync(".gitignore", "utf8") : "";
  if (!/^\.axiom\/?$/m.test(ignore)) { if (!dry) writeFileSync(".gitignore", `${ignore}${ignore && !ignore.endsWith("\n") ? "\n" : ""}.axiom/\n`); did.push(".gitignore (.axiom/)"); }
  if (has("--ci")) { const file = ".github/workflows/axiom-gate.yml"; if (existsSync(file)) left.push(`${file} exists`); else { if (!dry) { mkdirSync(dirname(file), { recursive: true }); writeFileSync(file, readFileSync(join(root, "templates/axiom-starter/axiom-gate.yml"))); } did.push(`${file} (check its build and serve lines)`); } }
  if (!existsSync("skills.lock.json") && !left.length) { const ok = dry || spawnSync(process.execPath, [audit, "lock"], { encoding: "utf8" }).status === 0; ok ? did.push("skills.lock.json") : left.push("skills.lock.json: another skill here needs a look first; run the skills check"); }
  if (!has("--no-browser")) {
    if (dry) did.push("playwright and Chromium");
    else {
      const go = (cmd, args) => spawnSync(cmd, args, { stdio: "inherit", shell: process.platform === "win32" }).status === 0;
      if (!existsSync("package.json")) writeFileSync("package.json", '{\n  "private": true\n}\n');
      const ok = go("npm", ["install", "-D", "playwright"]) && go("npx", ["playwright", "install", "chromium"]);
      ok ? did.push("playwright and Chromium") : left.push("browser: npm install -D playwright && npx playwright install chromium");
    }
  }
  console.log(`${dry ? "Would write" : "Done"}:\n${did.map(d => `  ${d}`).join("\n") || "  nothing, all in place"}${left.length ? `\nNot touched:\n${left.map(d => `  ${d}`).join("\n")}` : ""}\n\nNow ask your agent for a page, or run: npx github:dakazux/axiom-design-os gate <page>`);
  process.exitCode = left.length ? 1 : 0;
} else if (command === "mcp") await import("./mcp.mjs");
else if (SCRIPTS[command]) process.exitCode = spawnSync(process.execPath, [join(source, SCRIPTS[command]), ...rest], { stdio: "inherit" }).status ?? 2;
else { console.error(`Usage: axiom init | mcp | ${Object.keys(SCRIPTS).join(" | ")}`); process.exitCode = 2; }
