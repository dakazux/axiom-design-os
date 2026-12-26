#!/usr/bin/env node
// AXIOM Tokens. Moves tokens between CSS and the DTCG format (2025.10), watches
// deprecated ones, and measures drift between two sources.
//
//   node tokens.mjs export tokens.css --out design/     light.tokens.json, dark.tokens.json
//   node tokens.mjs css light.tokens.json [--dark dark.tokens.json] [--out tokens.css]
//   node tokens.mjs check light.tokens.json [--src folder]   format, aliases, deprecated use
//   node tokens.mjs drift <a> <b> [--theme dark] [--limit 0.02]   css or json, either side
//
// Exit: 0 ok | 1 broken or drifted | 2 usage
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { extname, join } from "node:path";
import { parseArgs } from "./browser.mjs";
import { css as oklch, fit, parse, toLinear } from "./color.mjs";

const EXT = "io.github.dakazux.axiom";
const args = parseArgs(process.argv.slice(2)), [command, first, second] = args._;
const stop = message => { console.error(message); process.exit(2); };
const round = (n, d = 4) => +n.toFixed(d);
const hex = color => `#${toLinear(fit(color)).map(v => { const c = Math.min(1, Math.max(0, v)); return Math.round((c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055) * 255).toString(16).padStart(2, "0"); }).join("")}`;

/** CSS custom properties per theme. */
function fromCss(source) {
  const themes = { light: {}, dark: {} };
  let dark = false, depth = 0;
  for (const line of source.replace(/\/\*[\s\S]*?\*\//g, "").replace(/([^;{}\s])\s*}/g, "$1;}").replace(/([{};])/g, "$1\n").split("\n")) {
    if (/prefers-color-scheme:\s*dark|\.dark\b|data-theme=["']?dark/.test(line)) { dark = true; depth = 0; }
    const m = line.match(/--([\w-]+)\s*:\s*(.+);/);
    if (m) themes[dark ? "dark" : "light"][m[1]] = m[2].trim();
    if (dark) { depth += (line.match(/{/g) ?? []).length - (line.match(/}/g) ?? []).length; if (depth <= 0 && line.includes("}")) dark = false; }
  }
  return themes;
}
function toToken(value) {
  let m = value.match(/^var\(--([\w-]+)\)$/);
  if (m) return { $value: `{${m[1]}}` };
  const color = parse(value);
  if (color) {
    const alpha = value.match(/\/\s*([\d.]+)(%?)\s*\)/);
    return { $type: "color", $value: { colorSpace: "oklch", components: [round(color.l), round(color.c), round(color.h, 2)], ...alpha ? { alpha: alpha[1] / (alpha[2] ? 100 : 1) } : {}, hex: hex(color) } };
  }
  if ((m = value.match(/^(-?[\d.]+)(px|rem)$/))) return { $type: "dimension", $value: { value: +m[1], unit: m[2] } };
  if ((m = value.match(/^([\d.]+)(ms|s)$/))) return { $type: "duration", $value: { value: +m[1], unit: m[2] } };
  if ((m = value.match(/^cubic-bezier\(([^)]+)\)$/))) return { $type: "cubicBezier", $value: m[1].split(",").map(Number) };
  if (/^-?[\d.]+$/.test(value)) return { $type: "number", $value: +value };
  return null;
}
/** Every token in a DTCG tree, flat, with inherited type and deprecation. */
function flatten(tree, path = [], type, deprecated) {
  const t = tree.$type ?? type, d = tree.$deprecated ?? deprecated;
  if ("$value" in tree) return [{ name: path.join("-"), path: path.join("."), type: t, value: tree.$value, deprecated: d, next: tree.$extensions?.[EXT]?.supersededBy }];
  return Object.entries(tree).filter(([k, v]) => (!k.startsWith("$") || k === "$root") && v && typeof v === "object").flatMap(([k, v]) => flatten(v, k === "$root" ? path : [...path, k], t, d));
}
const key = name => name.replace(/[\s/.]+/g, "-").toLowerCase();
function resolveAlias(token, all, seen = []) {
  const ref = typeof token?.value === "string" && token.value.match(/^\{([^}]+)\}$/)?.[1];
  if (!ref) return token;
  if (seen.includes(ref)) return null;
  const next = all.find(t => t.path === ref);
  return next ? resolveAlias(next, all, [...seen, ref]) : null;
}
function toCss(token) {
  const v = token.value;
  if (typeof v === "string" && /^\{.+\}$/.test(v)) return `var(--${key(v.slice(1, -1))})`;
  if (token.type === "color") {
    if (typeof v === "string") return v;
    const c = v.components.map(n => n === "none" ? "none" : n), a = v.alpha !== undefined && v.alpha < 1 ? ` / ${v.alpha}` : "";
    if (v.colorSpace === "oklch") return `oklch(${round(c[0] * 100, 2)}% ${c[1]} ${c[2]}${a})`;
    if (v.colorSpace === "hsl") return `hsl(${c[0]} ${c[1]}% ${c[2]}%${a})`;
    return `color(${v.colorSpace} ${c.join(" ")}${a})`;
  }
  if (token.type === "cubicBezier") return `cubic-bezier(${v.join(", ")})`;
  if (token.type === "fontFamily") return [].concat(v).map(f => /^[\w-]+$/.test(f) ? f : `"${f}"`).join(", ");
  if (v && typeof v === "object" && "unit" in v) return `${v.value}${v.unit}`;
  return typeof v === "object" ? null : String(v);
}
function colorOf(token) {
  const v = token?.value;
  if (token?.type !== "color") return null;
  if (typeof v === "string") return parse(v);
  const n = v.components?.map(x => x === "none" ? 0 : x);
  if (v.colorSpace === "oklch") return { l: n[0], c: n[1], h: n[2] };
  if (v.colorSpace === "srgb") return parse(`rgb(${n.map(x => `${x * 100}%`).join(" ")})`);
  if (v.colorSpace === "hsl") return parse(`hsl(${n[0]} ${n[1]}% ${n[2]}%)`);
  return v.hex ? parse(v.hex) : null;
}
function load(file, theme = "light") {
  if (!file || !existsSync(file)) stop(`Not found: ${file}`);
  const text = readFileSync(file, "utf8");
  if (extname(file) !== ".css") try { return flatten(JSON.parse(text)); } catch (e) { stop(`${file}: ${e.message}`); }
  const { light, dark } = fromCss(text), set = theme === "dark" ? { ...light, ...dark } : light;
  return Object.entries(set).map(([name, v]) => { const t = toToken(v); return t && { name, path: name, type: t.$type, value: t.$value }; }).filter(Boolean);
}

if (command === "export" && first && args.out) {
  if (!existsSync(first)) stop(`Not found: ${first}`);
  const { light, dark } = fromCss(readFileSync(first, "utf8")), skipped = [];
  mkdirSync(args.out, { recursive: true });
  for (const [theme, set] of [["light", light], ["dark", { ...light, ...dark }]]) {
    if (theme === "dark" && !Object.keys(dark).length) continue;
    const tree = {};
    for (const [name, value] of Object.entries(set)) { const t = toToken(value); if (t) tree[name] = t; else if (theme === "light") skipped.push(name); }
    // An alias carries no type of its own; tools like it when the type is said.
    const flat = flatten(tree);
    for (const t of flat) if (!t.type) { const end = resolveAlias(t, flat); if (end) tree[t.name] = { $type: end.type, ...tree[t.name] }; else { delete tree[t.name]; if (theme === "light") skipped.push(t.name); } }
    writeFileSync(join(args.out, `${theme}.tokens.json`), `${JSON.stringify(tree, null, 2)}\n`);
    console.log(`${join(args.out, `${theme}.tokens.json`)}: ${Object.keys(tree).length} tokens`);
  }
  if (skipped.length) console.log(`Left out, no DTCG type fits: ${skipped.join(", ")}`);
} else if (command === "css" && first) {
  const block = (tokens, pad) => tokens.map(t => { const v = toCss(t); return v === null ? `${pad}/* ${t.path}: ${t.type} has no single CSS value */` : `${pad}--${key(t.name)}: ${v};${t.deprecated ? ` /* deprecated${t.next ? `, use --${key(t.next)}` : ""} */` : ""}`; }).join("\n");
  const light = load(first), dark = args.dark ? load(args.dark).filter(d => JSON.stringify(d.value) !== JSON.stringify(light.find(l => l.path === d.path)?.value)) : [];
  const sheet = `:root {\n${dark.length ? "  color-scheme: light dark;\n" : ""}${block(light, "  ")}\n}\n${dark.length ? `@media (prefers-color-scheme: dark) {\n  :root {\n${block(dark, "    ")}\n  }\n}\n` : ""}`;
  if (args.out) writeFileSync(args.out, sheet); else console.log(sheet);
} else if (command === "check" && first) {
  const all = load(first), issues = [], add = (level, id, detail) => issues.push({ level, id, detail });
  const tree = extname(first) === ".css" ? {} : JSON.parse(readFileSync(first, "utf8"));
  (function names(node, path) { for (const [k, v] of Object.entries(node)) if (!k.startsWith("$") && v && typeof v === "object") { if (/[{}.]/.test(k)) add("fail", "name", `"${[...path, k].join(" > ")}" may not contain { } or .`); names(v, [...path, k]); } })(tree, []);
  for (const t of all) {
    const end = resolveAlias(t, all);
    if (!end) { add("fail", "alias", `${t.path} points to ${t.value}, which is missing or circular`); continue; }
    if (!t.type && !end.type) add("fail", "type", `${t.path} has no $type`);
    if (t.type === "color" && typeof t.value === "string" && !/^\{/.test(t.value)) add("warn", "old-colour", `${t.path}: 2025.10 wants an object with colorSpace and components`);
    if (["dimension", "duration"].includes(t.type) && typeof t.value === "string" && !/^\{/.test(t.value)) add("warn", "old-unit", `${t.path}: 2025.10 wants { value, unit }`);
    if (t.deprecated && !t.next) add("warn", "no-successor", `${t.path} is deprecated without $extensions["${EXT}"].supersededBy`);
    if (t.next && !all.some(o => o.path === t.next)) add("fail", "successor", `${t.path} is replaced by ${t.next}, which does not exist`);
    if (!t.deprecated && typeof t.value === "string") { const ref = all.find(o => `{${o.path}}` === t.value); if (ref?.deprecated) add("fail", "rests-on-deprecated", `${t.path} still points to ${ref.path}`); }
  }
  if (args.src) {
    const old = all.filter(t => t.deprecated), files = dir => readdirSync(dir, { withFileTypes: true }).flatMap(e => ["node_modules", ".git", "dist", "build"].includes(e.name) ? [] : e.isDirectory() ? files(join(dir, e.name)) : /\.(css|scss|html|[jt]sx?|mjs|vue|svelte|astro)$/.test(e.name) && statSync(join(dir, e.name)).size < 2e6 ? [join(dir, e.name)] : []);
    for (const file of files(args.src)) { const text = readFileSync(file, "utf8"); for (const t of old) { const n = [...text.matchAll(new RegExp(`var\\(\\s*--${key(t.name)}(?![\\w-])`, "g"))].length; if (n) add("fail", "deprecated-use", `${file}: ${n}x --${key(t.name)}${t.next ? `, use --${key(t.next)}` : ""}`); } }
  }
  const failed = issues.filter(i => i.level === "fail").length;
  console.log(`Tokens: ${failed ? "FAIL" : "PASS"}  (${all.length} tokens, ${failed} failures, ${issues.length - failed} warnings)`);
  for (const i of issues) console.log(`  ${i.level.toUpperCase()}  ${i.id}: ${i.detail}`);
  process.exitCode = failed ? 1 : 0;
} else if (command === "drift" && first && second) {
  const [a, b] = [first, second].map(f => load(f, args.theme)), limit = +(args.limit ?? 0.02), lines = [];
  const index = new Map(b.map(t => [key(t.name), t])), seen = new Set();
  let same = 0;
  for (const t of a) {
    const name = key(t.name), other = index.get(name); seen.add(name);
    if (!other) { lines.push(["only in first", name, ""]); continue; }
    const [x, y] = [resolveAlias(t, a), resolveAlias(other, b)], [p, q] = [colorOf(x), colorOf(y)];
    if (p && q) {
      const xy = c => [c.l, c.c * Math.cos(c.h * Math.PI / 180), c.c * Math.sin(c.h * Math.PI / 180)], d = Math.hypot(...xy(p).map((v, i) => v - xy(q)[i]));
      const [m, n] = [x.value.alpha ?? 1, y.value.alpha ?? 1];
      if (d > limit || Math.abs(m - n) > 0.01) lines.push(["drift", name, `${oklch(p)} / ${oklch(q)}, ${d.toFixed(3)} apart${m !== n ? `, alpha ${m} / ${n}` : ""}`]); else same++;
    } else if (!x || !y) lines.push(["drift", name, "an alias leads nowhere"]);
    else if (toCss(x) !== toCss(y)) lines.push(["drift", name, `${toCss(x)} / ${toCss(y)}`]); else same++;
  }
  for (const t of b) if (!seen.has(key(t.name))) lines.push(["only in second", key(t.name), ""]);
  const drift = lines.filter(l => l[0] === "drift").length;
  if (!same && !drift) { console.error("No token name exists on both sides; nothing was compared."); process.exit(1); }
  console.log(`Drift: ${drift ? "FAIL" : "PASS"}  (${same} equal, ${drift} drifted, ${lines.length - drift} on one side only; limit ${limit} OKLab)`);
  for (const [kind, name, detail] of lines.sort((p, q) => p[0].localeCompare(q[0]))) console.log(`  ${kind === "drift" ? "FAIL" : "note"}  ${kind}: ${name} ${detail}`);
  process.exitCode = drift ? 1 : 0;
} else stop("Usage: node tokens.mjs export <tokens.css> --out <folder> | css <light.json> [--dark <dark.json>] | check <file> [--src folder] | drift <a> <b> [--theme dark]");
