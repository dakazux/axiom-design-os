#!/usr/bin/env node
// AXIOM Tokens. Moves tokens between CSS and the DTCG format (2025.10), explains them
// to people and agents, and measures whether code really uses them.
//
//   node tokens.mjs guide tokens.css --out design/tokens.md   what each token is for
//   node tokens.mjs guide tokens.css --check design/tokens.md  fails when that is stale
//   node tokens.mjs use tokens.css --src apps/shop [--src apps/admin] [--min 80]
//   node tokens.mjs export tokens.css --out design/     one file per theme (and brand),
//                                                        plus tokens.resolver.json
//   node tokens.mjs css light.tokens.json [--dark dark.tokens.json] [--out tokens.css]
//   node tokens.mjs check light.tokens.json [--src folder]   format, aliases, deprecated use
//   node tokens.mjs drift <a> <b> [--theme dark] [--limit 0.02]   css or json, either side
//
// A comment behind a token travels with it: `--gap: 12px; /* between cards */` becomes
// its description, `/* proposed: why */` and `/* deprecated, use --x */` its status.
// Exit: 0 ok | 1 broken, stale or drifted | 2 usage
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { extname, join, resolve } from "node:path";
import { parseArgs } from "./browser.mjs";
import { CONTRACT, brandNames, contrast, css as oklch, fit, forBrand, parse, toLinear } from "./color.mjs";

const EXT = "io.github.dakazux.axiom";
const args = parseArgs(process.argv.slice(2), ["json"]), [command, first, second] = args._;
const stop = message => { console.error(message); process.exit(2); };
const round = (n, d = 4) => +n.toFixed(d);
const hex = color => `#${toLinear(fit(color)).map(v => { const c = Math.min(1, Math.max(0, v)); return Math.round((c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055) * 255).toString(16).padStart(2, "0"); }).join("")}`;

/** What the names from color.mjs are for. Other names explain themselves in a comment. */
const USE = {
  "surface": "page and card ground", "surface-raised": "something lying on the page", "surface-sunken": "wells, table heads, quiet areas", "text": "reading text and headings", "text-muted": "secondary text, still 4.5:1", "line": "dividers; decoration, not controls", "line-control": "borders of inputs and checkboxes, 3:1",
  "action": "the one thing to press", "action-hover": "action under a pointer", "action-pressed": "action while pressed", "on-action": "text and icons on action", "on-action-pressed": "text on action-pressed", "action-quiet": "selected row, quiet button ground", "action-text": "links and text buttons", "focus": "focus ring",
  "danger": "errors and destructive actions", "on-danger": "text on danger", "warning": "needs attention, nothing broken", "on-warning": "text on warning", "success": "done and saved", "on-success": "text on success"
};
/** Comments behind tokens: description, proposed, deprecated. */
function notes(source) {
  const out = {};
  for (const [, name, note] of source.matchAll(/--([\w-]+)\s*:[^;{}]*;[ \t]*\/\*\s*([^*]+?)\s*\*\//g)) {
    const old = note.match(/^deprecated(?:,?\s*use\s+--([\w-]+))?/i), idea = note.match(/^proposed:?\s*(.*)/i);
    out[name] ??= old ? { deprecated: old[1] ? `Use ${old[1]}` : true, next: old[1] } : idea ? { status: "proposed", description: idea[1] || undefined } : { description: note };
  }
  return out;
}
const describe = (token, name, said) => {
  const n = said[name] ?? {}, text = n.description ?? USE[name], own = { ...n.next ? { supersededBy: n.next } : {}, ...n.status ? { status: n.status } : {} };
  return { ...token, ...text ? { $description: text } : {}, ...n.deprecated ? { $deprecated: n.deprecated } : {}, ...Object.keys(own).length ? { $extensions: { [EXT]: own } } : {} };
};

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
function toToken(value, name = "") {
  if (/^font|family/.test(name) && /[,"']|^[a-z][\w -]*$/i.test(value) && !/^var\(|^\d/.test(value)) return { $type: "fontFamily", $value: value.split(",").map(f => f.trim().replace(/^["']|["']$/g, "")) };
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
  if ("$value" in tree) return [{ name: path.join("-"), path: path.join("."), type: t, value: tree.$value, deprecated: d, next: tree.$extensions?.[EXT]?.supersededBy, status: tree.$extensions?.[EXT]?.status, description: tree.$description }];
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
  const { light, dark } = fromCss(args.brand ? forBrand(text, args.brand) : brandNames(text).length ? forBrand(text) : text), set = theme === "dark" ? { ...light, ...dark } : light, said = notes(text);
  return Object.entries(set).map(([name, v]) => { const t = toToken(v, name); return t && { name, path: name, type: t.$type, value: t.$value, ...said[name], description: said[name]?.description ?? USE[name] }; }).filter(Boolean);
}

const stamp = text => createHash("sha256").update(text.replace(/\r\n/g, "\n")).digest("hex").slice(0, 16);
/** The page an agent reads before it writes interface code. */
function guide(file) {
  const text = readFileSync(file, "utf8"), light = load(file), dark = load(file, "dark"), brands = brandNames(text), twin = name => dark.find(t => t.name === name);
  const themed = JSON.stringify(light.map(t => t.value)) !== JSON.stringify(dark.map(t => t.value));
  const refs = new Set(light.filter(t => typeof t.value === "string").map(t => t.value.slice(1, -1))), depth = t => { const next = typeof t?.value === "string" && light.find(o => `{${o.path}}` === t.value); return next ? 1 + depth(next) : 0; };
  const family = t => { const m = t.name.match(/^(.*)-\d+$/); return m && light.filter(o => o.name.startsWith(`${m[1]}-`) && /-\d+$/.test(o.name)).length >= 5 ? m[1] : null; };
  const isColor = t => !!colorOf(resolveAlias(t, light)), live = light.filter(t => !t.deprecated), colours = live.filter(isColor);
  const raw = colours.filter(t => !(t.name in USE) && depth(t) === 0 && (family(t) || refs.has(t.path))), meaning = colours.filter(t => !raw.includes(t) && (t.name in USE || (depth(t) < 2 && !(typeof t.value === "string" && t.value.slice(1, -1) in USE)))), parts = colours.filter(t => !raw.includes(t) && !meaning.includes(t)), rest = live.filter(t => !isColor(t));
  const shade = (t, all) => { const c = colorOf(resolveAlias(t, all)); return c ? hex(c) : ""; }, mark = t => t.status === "proposed" ? " (proposed, do not use yet)" : "";
  const pairs = [...CONTRACT.map(([a, b]) => [a, b]), ...colours.filter(t => t.name.startsWith("on-")).map(t => [t.name, t.name.slice(3)])].filter(([a, b], i, all) => [a, b].every(n => colours.some(t => t.name === n)) && all.findIndex(p => p[0] === a && p[1] === b) === i);
  const ratio = ([a, b], all) => contrast(...[a, b].map(n => colorOf(resolveAlias(all.find(t => t.name === n), all)))).toFixed(1), row = cells => `| ${cells.join(" | ")} |`, both = (a, b) => themed ? [a, b] : [a];
  const table = (head, rows) => rows.length ? `${row(head)}\n${row(head.map(() => "---"))}\n${rows.map(row).join("\n")}\n` : "";
  return `<!-- axiom-tokens ${stamp(text)} Written by tokens.mjs guide. Change the CSS, then run it again. -->
# Tokens

For whoever writes interface code here, person or agent. The values live in the CSS file; this
page says what they are for.

1. Use the names under **Meaning** and **Parts**. No raw colour, and no name from **Raw material** in a component.
2. Nothing fits? Do not invent a name or a value. Take the nearest and say so, or add a line with \`/* proposed: why */\`.
3. Text goes on the ground it was checked on, see **Checked pairs**.
${themed ? "4. Dark mode is already in the tokens. Write no second set of colours.\n" : ""}${brands.length ? `${themed ? 5 : 4}. Brands: \`<html data-brand="${brands.join(' | ')}">\`. Names are the same in all of them; values below are ${brands[0]}. Never branch on the brand in a component.\n` : ""}
## Meaning

${table(["Token", "For", ...both("Light", "Dark")], meaning.map(t => [`\`--${t.name}\``, `${t.description ?? "**not described; add a comment in the CSS**"}${mark(t)}`, ...both(shade(t, light), shade(twin(t.name), dark))]))}
${pairs.length ? `## Checked pairs\n\n${table(["Text", "On", ...both("Light", "Dark")], pairs.map(p => [`\`--${p[0]}\``, `\`--${p[1]}\``, ...both(`${ratio(p, light)}:1`, `${ratio(p, dark)}:1`)]))}\n` : ""}${parts.length ? `## Parts\n\n${table(["Token", "Is"], parts.map(t => [`\`--${t.name}\`${mark(t)}`, `\`--${key(t.value.slice(1, -1))}\``]))}\n` : ""}${rest.length ? `## Sizes, time and curves\n\n${table(["Token", "Value", "For"], rest.map(t => [`\`--${t.name}\``, toCss(t), `${t.description ?? ""}${mark(t)}`]))}\n` : ""}${light.some(t => t.deprecated) ? `## Retired\n\n${light.filter(t => t.deprecated).map(t => `- \`--${t.name}\`${t.next ? `, use \`--${t.next}\`` : ""}`).join("\n")}\n\n` : ""}${raw.length ? `## Raw material, not for components\n\n${[...new Set(raw.map(t => family(t) ? `\`--${family(t)}-*\`` : `\`--${t.name}\``))].join(", ")}\n` : ""}`;
}

const CODE = /\.(css|scss|less|html|[cm]?[jt]sx?|vue|svelte|astro)$/;
const codeFiles = dir => statSync(dir).isFile() ? [dir] : readdirSync(dir, { withFileTypes: true }).flatMap(e => ["node_modules", ".git", "dist", "build", "out", ".next", "coverage", ".agents", ".claude", ".axiom"].includes(e.name) || e.isSymbolicLink() ? [] : e.isDirectory() ? codeFiles(join(dir, e.name)) : CODE.test(e.name) && !/\.min\./.test(e.name) && statSync(join(dir, e.name)).size < 2e6 ? [join(dir, e.name)] : []);
/** Colours written by hand: in style sheets anywhere, in code only where they are clearly a colour. */
function handmade(file, text) {
  const COLOR = /#(?:[0-9a-f]{6}|[0-9a-f]{3})\b(?![\w-])|\b(?:rgb|hsl|oklch)a?\(\s*[\d.][^)]*\)/gi, clean = text.replace(/\/\*[\s\S]*?\*\//g, "").replace(/url\([^)]*\)/g, "");
  // Only what stands behind a property: `#add { }` is an id, not a colour.
  const values = css => [...css.matchAll(/[\w-]+\s*:\s*([^;{}]+)(?=[;}])/g)].map(m => m[1]);
  const areas = /\.(css|scss|less)$/.test(file) ? values(clean) : [...[...clean.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/gi)].flatMap(m => values(m[1])), ...[...clean.replace(/<style[^>]*>[\s\S]*?<\/style>/gi, "").matchAll(/(?:style|fill|stroke|stop-color|stopColor|color|background\w*|border\w*)\s*[=:]\s*\{?\s*(["'`])([^"'`}]*)/gi)].map(m => m[2]), ...[...clean.matchAll(/-\[(#[0-9a-f]{3,6}|(?:rgb|hsl|oklch)\([^\]]*\))\]/gi)].map(m => m[1])];
  return areas.flatMap(a => a.match(COLOR) ?? []);
}

if (command === "export" && first && args.out) {
  if (!existsSync(first)) stop(`Not found: ${first}`);
  const source = readFileSync(first, "utf8"), brands = brandNames(source), said = notes(source), skipped = [], contexts = {};
  mkdirSync(args.out, { recursive: true });
  for (const brand of brands.length ? brands : [null]) { const { light, dark } = fromCss(brand ? forBrand(source, brand) : source); for (const [theme, set] of [["light", light], ["dark", { ...light, ...dark }]]) {
    if (theme === "dark" && !Object.keys(dark).length) continue;
    const tree = {}, name_ = `${brand ? `${brand}.` : ""}${theme}`;
    for (const [name, value] of Object.entries(set)) { const t = toToken(value, name); if (t) tree[name] = t; else if (theme === "light") skipped.push(name); }
    // An alias carries no type of its own; tools like it when the type is said.
    const flat = flatten(tree);
    for (const t of flat) if (!t.type) { const end = resolveAlias(t, flat); if (end) tree[t.name] = { $type: end.type, ...tree[t.name] }; else { delete tree[t.name]; if (theme === "light") skipped.push(t.name); } }
    for (const name of Object.keys(tree)) tree[name] = describe(tree[name], name, said);
    writeFileSync(join(args.out, `${name_}.tokens.json`), `${JSON.stringify(tree, null, 2)}\n`);
    contexts[name_] = [{ $ref: `${name_}.tokens.json` }];
    console.log(`${join(args.out, `${name_}.tokens.json`)}: ${Object.keys(tree).length} tokens`);
  } }
  // The standard's own way to say "one of these at a time". It wants two or more.
  const looks = Object.keys(contexts);
  if (looks.length > 1) { writeFileSync(join(args.out, "tokens.resolver.json"), `${JSON.stringify({ version: "2025.10", modifiers: { look: { description: brands.length ? "Brand and theme" : "Theme", contexts, default: looks[0] } }, resolutionOrder: [{ $ref: "#/modifiers/look" }] }, null, 2)}\n`); console.log(`${join(args.out, "tokens.resolver.json")}: ${looks.join(", ")}`); }
  if (skipped.length) console.log(`Left out, no DTCG type fits: ${[...new Set(skipped)].join(", ")}`);
} else if (command === "guide" && first && (args.out || args.check)) {
  if (!existsSync(first)) stop(`Not found: ${first}`);
  if (args.check) {
    const old = existsSync(args.check) ? readFileSync(args.check, "utf8").match(/axiom-tokens (\w+)/)?.[1] : null, fresh = old === stamp(readFileSync(first, "utf8"));
    console.log(`Token guide: ${fresh ? "PASS  (current)" : `FAIL  (${old ? `${args.check} describes an older ${first}` : `${args.check} is missing`}; run: tokens.mjs guide ${first} --out ${args.check})`}`);
    process.exitCode = fresh ? 0 : 1;
  } else { const page = guide(first), bare = (page.match(/\*\*not described/g) ?? []).length; writeFileSync(args.out, page); console.log(`${args.out} written${bare ? `; ${bare} token(s) have no description` : ""}. Tell agents once, in AGENTS.md: "Before interface code, read ${args.out}."`); }
} else if (command === "use" && first && args.src) {
  const all = load(first), own = resolve(first), names = new Set(all.map(t => t.name)), tints = all.map(t => [t, colorOf(resolveAlias(t, all))]).filter(([, c]) => c), tinted = new Set(tints.map(([t]) => t.name)), xy = c => [c.l, c.c * Math.cos(c.h * Math.PI / 180), c.c * Math.sin(c.h * Math.PI / 180)];
  // A raw colour that has a twin is best replaced by the name closest to its meaning.
  const twin = c => tints.map(([t, o]) => [t, Math.hypot(...xy(c).map((v, i) => v - xy(o)[i]))]).filter(([, d]) => d <= 0.02).sort((a, b) => (a[0].name in USE ? 0 : 1) - (b[0].name in USE ? 0 : 1) || a[1] - b[1])[0]?.[0].name;
  const seen = new Set(), rows = []; let bad = false;
  for (const src of [].concat(args.src)) {
    if (!existsSync(src)) stop(`Not found: ${src}`);
    const files = codeFiles(src).filter(f => resolve(f) !== own), texts = files.map(f => [f, readFileSync(f, "utf8")]), defined = new Set(texts.flatMap(([, t]) => [...t.matchAll(/--([\w-]+)["'`]?\s*[:,\]]/g)].map(m => m[1])));
    let from = 0, raw = 0; const near = {}, changed = {}, invented = {};
    for (const [file, text] of texts) {
      for (const [, name, more] of text.matchAll(/var\(\s*--([\w-]+)\s*(,)?/g)) { if (names.has(name)) { seen.add(name); if (tinted.has(name)) from++; } else if (!defined.has(name) && !more) invented[name] ??= file; }
      for (const c of handmade(file, text)) { raw++; const color = parse(c), t = color && !/\/\s*(0?\.|\d{1,2}%)|a\([^)]*,\s*0?\.\d+\s*\)/.test(c) && twin(color); if (t) { near[`${c} = --${t}`] = (near[`${c} = --${t}`] ?? 0) + 1; } }
      for (const [, name] of text.replace(/\/\*[\s\S]*?\*\//g, "").matchAll(/(?:^|[;{\s"'])--([\w-]+)\s*:/g)) if (names.has(name)) changed[name] = (changed[name] ?? 0) + 1;
    }
    const reach = from + raw ? Math.round(from / (from + raw) * 100) : null, twins = Object.values(near).reduce((a, b) => a + b, 0);
    rows.push({ src, files: files.length, reach, from, raw, twins, near, changed, invented });
    if (Object.keys(invented).length || (args.min && reach !== null && reach < +args.min)) bad = true;
  }
  if (args.json) console.log(JSON.stringify({ rows, unused: [...names].filter(n => !seen.has(n)) }, null, 2));
  else {
    console.log(`Token use: ${bad ? "FAIL" : "PASS"}`);
    for (const r of rows) {
      const top = o => Object.entries(o).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([k, n]) => `${k} (${n}x)`).join(", "), n = Object.keys(r.changed).length, lost = Object.entries(r.invented);
      console.log(`\n${r.src}: ${r.files} files\n  reach       ${r.reach === null ? "no colour found" : `${r.reach}% of colours come from a token (${r.from} of ${r.from + r.raw})`}\n  conformity  ${r.raw} colours by hand${r.twins ? `, ${r.twins} of them have a token: ${top(r.near)}` : ""}\n  overrides   ${n ? `${n} token(s) redefined: ${top(r.changed)}` : "none"}`);
      if (lost.length) console.log(`  FAIL  invented: ${lost.slice(0, 4).map(([k, f]) => `--${k} in ${f}`).join(", ")}${lost.length > 4 ? ` and ${lost.length - 4} more` : ""}; no such token, the browser drops the line`);
    }
    const meant = [...names].filter(x => x in USE && !seen.has(x));
    if (meant.length) console.log(`\nUsed nowhere: ${meant.join(", ")}`);
    console.log("\nTrust is not in the code. Ask the teams: did you look here first, and would you again? Overrides are its nearest trace.");
  }
  process.exitCode = bad ? 1 : 0;
} else if (command === "css" && first) {
  const block = (tokens, pad) => tokens.map(t => { const v = toCss(t); return v === null ? `${pad}/* ${t.path}: ${t.type} has no single CSS value */` : `${pad}--${key(t.name)}: ${v};${t.deprecated ? ` /* deprecated${t.next ? `, use --${key(t.next)}` : ""} */` : t.status === "proposed" ? ` /* proposed${t.description ? `: ${t.description.replaceAll("*/", "")}` : ""} */` : t.description && t.description !== USE[t.name] ? ` /* ${t.description.replaceAll("*/", "")} */` : ""}`; }).join("\n");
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
    const old = all.filter(t => t.deprecated), early = all.filter(t => t.status === "proposed");
    for (const file of codeFiles(args.src)) { if (resolve(file) === resolve(first)) continue; const text = readFileSync(file, "utf8"); for (const t of old) { const n = [...text.matchAll(new RegExp(`var\\(\\s*--${key(t.name)}(?![\\w-])`, "g"))].length; if (n) add("fail", "deprecated-use", `${file}: ${n}x --${key(t.name)}${t.next ? `, use --${key(t.next)}` : ""}`); }
      for (const t of early) if (new RegExp(`var\\(\\s*--${key(t.name)}(?![\\w-])`).test(text)) add("warn", "proposed-use", `${file}: --${key(t.name)} is only proposed; decide it before others copy it`); }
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
} else stop("Usage: node tokens.mjs guide <tokens.css> --out|--check tokens.md | use <tokens.css> --src <folder> [--min 80] | export <tokens.css> --out <folder> | css <light.json> [--dark <dark.json>] | check <file> [--src folder] | drift <a> <b> [--theme dark] [--brand name]");
