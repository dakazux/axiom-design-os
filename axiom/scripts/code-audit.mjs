#!/usr/bin/env node
// AXIOM Code Audit: what a reviewer would send back before looking at the design.
//
//   node code-audit.mjs <folder|file> [--json]
//
// Reads text only. For a finding you have checked, write `axiom-ok: reason` on
// the same line. Exit: 0 clean (warnings allowed) | 1 failures | 2 usage
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { extname, join } from "node:path";
import { parseArgs } from "./browser.mjs";

const args = parseArgs(process.argv.slice(2), ["json"]), root = args._[0];
if (!root || !existsSync(root)) { console.error("Usage: node code-audit.mjs <folder|file> [--json]"); process.exit(2); }
const SKIP = new Set(["node_modules", ".git", "dist", "build", "out", ".next", "coverage", "vendor", ".axiom", ".agents", ".claude"]);
const files = p => statSync(p).isFile() ? [p] : readdirSync(p, { withFileTypes: true }).flatMap(e => SKIP.has(e.name) || e.isSymbolicLink() ? [] : e.isDirectory() ? files(join(p, e.name)) : /\.([cm]?[jt]sx?|vue|svelte|astro|html|css|scss)$/.test(e.name) && !/\.min\.|\.d\.ts$/.test(e.name) ? [join(p, e.name)] : []);
const script = /\.([cm]?[jt]sx?|vue|svelte|astro|html)$/, typed = /\.(tsx?|vue|svelte|astro)$/, style = /\.(css|scss|html|vue|svelte|astro)$/, test = /(\.|\/)(test|spec|stories)\.|__tests__/;
const RULES = [
  ["fail", "secret", script, /\b(ghp_\w{20}|github_pat_\w{20}|sk_live_\w{10}|sk-ant-[\w-]{10}|AKIA[0-9A-Z]{12}|xox[bp]-[\w-]{10}|AIza[\w-]{30})|-----BEGI[N] [A-Z ]*KEY/, "a key in code that reaches the browser"],
  ["fail", "eval", script, /(?<![\w.])eval\(|new Function\(/, "runs text as code"],
  ["fail", "debugger", script, /(^|[;{}\s])debugger\s*;/, "left behind"],
  ["warn", "raw-html", script, /dangerouslySetInnerHTML|v-html=|\{@html|\.(innerHTML|outerHTML)\s*\+?=\s*(?!\s*(["'][^"'`]*["']|``)\s*;?\s*$)|insertAdjacentHTML\([^,]+,\s*(?!["'])/, "is any part of this typed by a visitor? Then textContent or a sanitizer"], // axiom-ok: this is the rule itself
  ["warn", "console", script, /\bconsole\.(log|debug|table)\(/, "left behind"],
  ["warn", "any", typed, /(:\s*any\b|<any>|\bas any\b)/, "switches type checking off"],
  ["warn", "ts-ignore", typed, /@ts-(ignore|nocheck)/, "hides an error instead of explaining it"],
  ["warn", "message-origin", script, /addEventListener\(\s*["']message["'](?![\s\S]{0,300}origin)/, "check event.origin first"]
];
const issues = [], add = (level, id, where, detail) => { const old = issues.find(i => i.id === id); if (old) old.count++; else issues.push({ level, id, count: 1, where, detail }); };
const list = files(root);
let important = 0, inline = 0;
for (const file of list) {
  const text = readFileSync(file, "utf8"), lines = text.split("\n"), source = !test.test(file);
  if (source) for (const [level, id, kind, rule, detail] of RULES) if (kind.test(file) && !(id === "console" && text.startsWith("#!"))) lines.forEach((line, i) => { if (line.length < 5000 && !/axiom-ok:/.test(line) && !/^\s*(\/\/|\*|<!--)/.test(line) && rule.test(id === "message-origin" ? lines.slice(i, i + 8).join("\n") : line) && (id !== "message-origin" || /["']message["']/.test(line))) add(level, id, `${file}:${i + 1}`, detail); });
  if (style.test(file)) important += (text.match(/!important/g) ?? []).length - (text.match(/@media[^{]*(reduced-motion|print|forced-colors)[^{]*\{(?:[^{}]*\{[^{}]*\})*[^{}]*\}/g) ?? []).join("").split("!important").length + 1;
  inline += [...text.matchAll(/\sstyle=(["'])(.*?)\1/g)].filter(m => !/^\s*--/.test(m[2])).length;
  if (source && /\.([cm]?[jt]sx?)$/.test(extname(file))) {
    if (lines.length > 500) add("warn", "long-file", file, `${lines.length} lines; does it do one thing?`);
    // Deep nesting: count only lines that open a branch or loop.
    let depth = 0, stack = [];
    lines.forEach((line, i) => { for (const m of line.matchAll(/\b(if|for|while|switch)\s*\(|[{}]/g)) { if (m[1]) stack.push(null); else if (m[0] === "{") { if (stack.at(-1) === null) { stack[stack.length - 1] = "branch"; if (++depth === 5) add("warn", "deep-nesting", `${file}:${i + 1}`, "five branches deep; return early or name the inner part"); } else stack.push("block"); } else { while (stack.at(-1) === null) stack.pop(); if (stack.pop() === "branch") depth--; } } if (/;\s*$/.test(line)) while (stack.at(-1) === null) stack.pop(); });
  }
}
if (important > 5) add("warn", "important", root, `${important}x !important outside motion and print rules; the cascade has lost its order`);
if (inline > 8) add("warn", "inline-style", root, `${inline} style attributes with fixed values; they also block a strict CSP`);
const failed = issues.filter(i => i.level === "fail").length;
if (args.json) console.log(JSON.stringify({ files: list.length, issues }, null, 2));
else {
  console.log(`Code Audit: ${failed ? "FAIL" : "PASS"}  (${list.length} files, ${failed} failures, ${issues.length - failed} warnings)`);
  for (const i of issues.sort((a, b) => a.level.localeCompare(b.level))) console.log(`  ${i.level.toUpperCase()}  ${i.id}: ${i.count}x, ${i.where}. ${i.detail}`);
}
process.exitCode = failed ? 1 : 0;
