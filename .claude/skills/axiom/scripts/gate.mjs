#!/usr/bin/env node
// AXIOM Gate: every audit in one run, reported as a profile, not one number.
//
//   node gate.mjs <file.html|url> [--spec motion-spec.json] [--tokens tokens.css] [--shots dir] [--waive id:reason]
//
// Exit: 0 every gate passed | 1 something blocks | 2 could not run
import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { parseArgs } from "./browser.mjs";

const args = parseArgs(process.argv.slice(2));
const target = args._[0];
if (!target) {
  console.error("Usage: node gate.mjs <file.html|url> [--spec motion-spec.json] [--shots dir] [--waive id:reason]");
  process.exit(2);
}
const here = name => fileURLToPath(new URL(name, import.meta.url));
const run = (script, extra = []) => new Promise(done => {
  const child = spawn(process.execPath, [script, target, ...extra]);
  let output = "";
  child.stdout.on("data", d => { output += d; });
  child.stderr.on("data", d => { output += d; });
  child.on("close", code => done({ code, output: output.trimEnd() }));
});
const motion = here("../../axiom-effect-research/scripts/motion-audit.mjs");

// Frame rate is only honest when nothing else is running, so motion goes last.
const jobs = [
  ["tell", run(here("tell-score.mjs"), [].concat(args.waive ?? []).flatMap(w => ["--waive", w]))],
  ["hand", run(here("mobile-audit.mjs"), ["--shots", args.shots ?? ".axiom/shots"])],
  ["craft", run(here("craft-audit.mjs"))]
];
if (args.tokens) jobs.push(["colour", new Promise(done => {
  const child = spawn(process.execPath, [here("color.mjs"), "lint", args.tokens]);
  let output = "";
  child.stdout.on("data", d => { output += d; }); child.stderr.on("data", d => { output += d; });
  child.on("close", code => done({ code, output: output.trimEnd() }));
})]);
const profile = [];
for (const [name, job] of jobs) profile.push({ name, ...await job });
profile.push({ name: "motion", ...existsSync(motion)
  ? await run(motion, args.spec ? ["--spec", args.spec] : [])
  : { code: 2, output: "Motion Audit: axiom-effect-research is not installed next to axiom" } });
const results = profile;

console.log(results.map(r => r.output).join("\n\n"));
const count = (r, word) => (r.output.match(new RegExp(`^  ${word}  `, "gm")) ?? []).length;
console.log("\nPROFILE");
for (const r of profile) console.log(`  ${r.name.padEnd(8)} ${(r.code === 0 ? "pass" : r.code === 2 || r.code === 3 ? "not verified" : r.code === 15 ? "refactor" : "blocked").padEnd(13)} ${r.name === "tell" ? r.output.match(/\d+\/100/)?.[0] ?? "" : `${count(r, "FAIL")} failures, ${count(r, "WARN")} warnings`}`);
const broken = results.some(r => r.code === 2 || r.code === 3);
const blocked = results.some(r => r.code !== 0);
console.log(`\nGATE: ${broken ? "NOT VERIFIED" : blocked ? "CLOSED" : "OPEN. Now look at the screenshots (references/critique.md)."}`);
process.exitCode = broken ? 2 : blocked ? 1 : 0;
