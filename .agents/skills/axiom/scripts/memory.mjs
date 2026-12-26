#!/usr/bin/env node
// AXIOM Memory: design decisions as a graph in one append-only file.
//
//   node memory.mjs add <entity> --value "..." --why "..." [--type Decision] [--source file:line] [--on brand.accent,motion.signature]
//   node memory.mjs recall <entity>     the decision, what it rests on, what rests on it
//   node memory.mjs list
import { appendFileSync, existsSync, mkdirSync, readFileSync, readdirSync } from "node:fs";
import { parseArgs } from "./browser.mjs";

const TYPES = ["Decision", "Correction", "Incident", "Lesson", "Preference"];
const DIR = ".axiom/memory", FILE = `${DIR}/graph.jsonl`;
const args = parseArgs(process.argv.slice(2)), [command, entity] = args._;
// Older projects kept one file per entity; read those too.
const records = existsSync(DIR) ? readdirSync(DIR).filter(f => f.endsWith(".jsonl")).flatMap(f => readFileSync(`${DIR}/${f}`, "utf8").split("\n").filter(l => l.trim()).map(l => JSON.parse(l))) : [];
records.sort((a, b) => a.created_at.localeCompare(b.created_at));
const current = new Map(records.filter(r => !r.superseded_by).map(r => [r.entity, r]));
const line = r => `${r.entity} = ${r.value}${r.why ? `  (${r.type}: ${r.why})` : `  (${r.type})`}`;

if (command === "add" && /^[a-z]+(\.[a-z0-9-]+)+$/.test(entity ?? "") && args.value && args.why) {
  const type = args.type ?? "Decision", on = (args.on ?? "").split(",").map(s => s.trim()).filter(Boolean);
  if (!TYPES.includes(type)) { console.error(`--type is one of ${TYPES.join(", ")}`); process.exit(2); }
  const unknown = on.filter(e => !current.has(e));
  if (unknown.length) { console.error(`Unknown entity in --on: ${unknown.join(", ")}`); process.exit(2); }
  mkdirSync(DIR, { recursive: true });
  const old = current.get(entity);
  const [file, at] = (args.source ?? "").split(/:(?=\d+$)/);
  appendFileSync(FILE, `${JSON.stringify({ id: `mem_${Date.now().toString(36)}_${records.length}`, type, entity, value: args.value, why: args.why, depends_on: on.length ? on : old?.depends_on ?? [], provenance: file ? { file, line: at ? +at : null } : null, ungrounded: !file || undefined, replaces: old?.id, created_at: new Date().toISOString(), superseded_by: null })}\n`);
  console.log(old ? `Replaced: ${old.value} -> ${args.value}` : `Saved: ${entity}`);
  const touched = [...current.values()].filter(r => r.entity !== entity && r.depends_on?.includes(entity));
  if (old && touched.length) console.log(`Check these, they rest on it:\n${touched.map(r => `  ${line(r)}`).join("\n")}`);
} else if (command === "recall" && entity) {
  const start = current.get(entity);
  if (!start) { console.log(`Nothing recorded for ${entity}.`); process.exit(0); }
  const reach = next => { const seen = new Set([entity]), out = [], queue = [entity]; while (queue.length) for (const e of next(queue.shift())) if (!seen.has(e)) { seen.add(e); queue.push(e); if (current.has(e)) out.push(current.get(e)); } return out; };
  const under = reach(e => current.get(e)?.depends_on ?? []), over = reach(e => [...current.values()].filter(r => r.depends_on?.includes(e)).map(r => r.entity));
  console.log(line(start));
  if (under.length) console.log(`Rests on:\n${under.map(r => `  ${line(r)}`).join("\n")}`);
  if (over.length) console.log(`Changing it affects:\n${over.map(r => `  ${line(r)}`).join("\n")}`);
  const past = records.filter(r => r.entity === entity && r !== start);
  if (past.length) console.log(`Earlier: ${past.map(r => r.value).join(" -> ")}`);
} else if (command === "list") {
  console.log([...current.values()].map(line).join("\n") || "Empty.");
} else {
  console.error('Usage: node memory.mjs add <entity.name> --value "..." --why "..." [--on a.b,c.d] | recall <entity> | list');
  process.exit(2);
}
