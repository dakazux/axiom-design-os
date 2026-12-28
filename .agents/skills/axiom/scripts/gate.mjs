#!/usr/bin/env node
// AXIOM Gate: every audit in one run, reported as a profile, not one number.
//
//   node gate.mjs <file.html|url> [--spec motion-spec.json] [--tokens tokens.css]
//     [--src folder] [--task task.json] [--shots dir] [--waive id:reason]
//     [--budget page=600,script=80] [--report profile.json] [--strict]
//
// --strict also asks for the papers (Design Read, security table, memory record) and for
// the two looks of someone who did not build the page (eyes.mjs).
// Exit: 0 every gate passed | 1 something blocks | 2 could not run
import { spawn } from "node:child_process";
import { existsSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { parseArgs } from "./browser.mjs";
import { check, print } from "./eyes.mjs";
import { CHECKS } from "./honesty-audit.mjs";

const args = parseArgs(process.argv.slice(2), ["strict"]);
const target = args._[0];
if (!target) {
  console.error("Usage: node gate.mjs <file.html|url> [--spec motion-spec.json] [--tokens tokens.css] [--src folder] [--task task.json] [--strict]");
  process.exit(2);
}
const here = name => fileURLToPath(new URL(name, import.meta.url));
const run = (script, ...rest) => new Promise(done => {
  const child = spawn(process.execPath, [script, ...rest]);
  let output = "";
  child.stdout.on("data", d => { output += d; });
  child.stderr.on("data", d => { output += d; });
  child.on("close", code => done({ code, output: output.trimEnd() }));
});
const motion = here("../../axiom-effect-research/scripts/motion-audit.mjs");

/** The order of work leaves papers behind. Missing paper, skipped step. */
function papers() {
  const lines = [], need = (ok, what) => { if (!ok) lines.push(`  FAIL  ${what}`); }, text = f => existsSync(f) ? readFileSync(f, "utf8") : "";
  const read = text(".axiom/design-read.md"), security = text(".axiom/owasp.md"), memory = existsSync(".axiom/memory") && readdirSync(".axiom/memory").some(f => f.endsWith(".jsonl") && text(`.axiom/memory/${f}`).trim());
  need((read.match(/^[\s>*-]*\**[A-ZÇĞİÖŞÜ][A-ZÇĞİÖŞÜ ]{3,}\**\s*:\s*\**\s*\S/gm) ?? []).length >= 5, "design-read: .axiom/design-read.md needs its five filled lines");
  const rows = security.split("\n").filter(l => /^\|\s*\**A\d\d/.test(l));
  need(rows.length === 10 && rows.every(l => l.split("|").slice(1, -1).every(c => c.trim())), "security: .axiom/owasp.md needs A01-A10 with no empty cell");
  need(memory, "memory: no decision recorded yet (memory.mjs add)");
  need(args.spec, "motion-spec: pass --spec");
  return { code: lines.length ? 1 : 0, output: `Papers: ${lines.length ? "FAIL" : "PASS"}  (${lines.length} failures, 0 warnings)${lines.length ? `\n${lines.join("\n")}` : ""}` };
}

const waivers = [].concat(args.waive ?? []);
const jobs = [
  ["tell", run(here("tell-score.mjs"), target, ...waivers.filter(w => !(w.split(":")[0] in CHECKS)).flatMap(w => ["--waive", w]))],
  ["hand", run(here("mobile-audit.mjs"), target, "--shots", args.shots ?? ".axiom/shots")],
  ["craft", run(here("craft-audit.mjs"), target)],
  ["access", run(here("access-audit.mjs"), target)],
  ["honest", run(here("honesty-audit.mjs"), target, ...waivers.filter(w => w.split(":")[0] in CHECKS).flatMap(w => ["--waive", w]))]
];
if (args.tokens) jobs.push(["colour", run(here("color.mjs"), "lint", args.tokens)]);
if (args.src) jobs.push(["code", run(here("code-audit.mjs"), args.src)]);
const eyes = check(target);
if (args.strict) jobs.push(["papers", papers()], ["eyes", { code: eyes.fails.length ? 1 : 0, output: print(eyes) }]);
const profile = [];
for (const [name, job] of jobs) profile.push({ name, ...await job });
// Timing is only honest when nothing else is running, so these go last, one by one.
if (args.task) profile.push({ name: "task", ...await run(here("rehearse.mjs"), args.task, target) });
profile.push({ name: "speed", ...await run(here("vitals-audit.mjs"), target, ...args.budget ? ["--budget", args.budget] : []) });
profile.push({ name: "motion", ...existsSync(motion)
  ? await run(motion, target, ...args.spec ? ["--spec", args.spec] : [])
  : { code: 2, output: "Motion Audit: axiom-effect-research is not installed next to axiom" } });

const count = (r, word) => (r.output.match(new RegExp(`^  ${word}  `, "gm")) ?? []).length;
for (const r of profile) {
  r.result = r.code === 0 ? "pass" : r.code === 2 || r.code === 3 ? "not verified" : r.code === 15 ? "refactor" : "blocked";
  r.failures = r.name === "task" ? (r.output.match(/^  STUCK/gm) ?? []).length : count(r, "FAIL"); r.warnings = count(r, "WARN");
  r.note = r.name === "tell" ? r.output.match(/\d+\/100/)?.[0] ?? "" : r.name === "task" ? `${r.output.match(/\d+ of \d+ finished/)?.[0] ?? ""}${r.warnings ? `, ${r.warnings} warnings` : ""}` : `${r.failures} failures, ${r.warnings} warnings`;
}
console.log(profile.map(r => r.output).join("\n\n"));
console.log("\nPROFILE");
for (const r of profile) console.log(`  ${r.name.padEnd(8)} ${r.result.padEnd(13)} ${r.note}`);
const broken = profile.some(r => r.result === "not verified"), blocked = profile.some(r => r.code !== 0);
const gate = broken ? "NOT VERIFIED" : blocked ? "CLOSED" : "OPEN";
console.log(`\nGATE: ${gate}${gate === "OPEN" ? !eyes.fails.length ? ". Someone else has looked and would ship it." : ", as far as a script can see. Nobody else would ship it yet: node eyes.mjs check" : ""}`);
if (args.report) writeFileSync(args.report, `${JSON.stringify({ target, date: new Date().toISOString(), gate, profile: Object.fromEntries(profile.map(({ name, result, failures, warnings, note }) => [name, { result, failures, warnings, note }])) }, null, 2)}\n`);
process.exitCode = broken ? 2 : blocked ? 1 : 0;
