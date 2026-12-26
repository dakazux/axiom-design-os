#!/usr/bin/env node
// AXIOM Color. Compiles one seed into primitive, semantic and component tokens
// in OKLCH, proves the contrast contract, and lints any token file.
//
//   node color.mjs build --seed "#1f6f5c" [--ground "#c7e4e9"] [--out tokens.css]
//     --seed is what people press; --ground tints surfaces, lines and text
//   node color.mjs build --brands brands.json --out tokens.css
//     { "north": { "seed": "#..", "ground": "#..", "tokens": { "radius": "2px" } }, "south": {} }
//     one meaning layer for all, one primitive layer each; <html data-brand="south">
//   node color.mjs lint tokens.css
//
// WCAG 2.2 ratios decide. APCA is printed as advice when the project has the
// `apca-w3` package; its licence does not allow copying the code into MIT files.
// Exit: 0 ok | 1 a rule is broken | 2 usage
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { parseArgs } from "./browser.mjs";

const rad = Math.PI / 180;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const decode = v => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
const encode = v => v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055;

export function toLinear({ l, c, h }) {
  const a = c * Math.cos(h * rad), b = c * Math.sin(h * rad);
  const L = (l + 0.3963377774 * a + 0.2158037573 * b) ** 3, M = (l - 0.1055613458 * a - 0.0638541728 * b) ** 3, S = (l - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [4.0767416621 * L - 3.3077115913 * M + 0.2309699292 * S, -1.2684380046 * L + 2.6097574011 * M - 0.3413193965 * S, -0.0041960863 * L - 0.7034186147 * M + 1.707614701 * S];
}
function lab([r, g, b]) {
  const L = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b), M = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b), S = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [0.2104542553 * L + 0.793617785 * M - 0.0040720468 * S, 1.9779984951 * L - 2.428592205 * M + 0.4505937099 * S, 0.0259040371 * L + 0.7827717662 * M - 0.808675766 * S];
}
const fromLinear = rgb => { const [l, a, b] = lab(rgb); return { l, c: Math.hypot(a, b), h: (Math.atan2(b, a) / rad + 360) % 360 }; };
const inGamut = c => toLinear(c).every(v => v > -0.0005 && v < 1.0005);
/** Lower chroma until sRGB can show it. Lightness and hue stay. */
export function fit(color) {
  if (inGamut(color)) return color;
  let low = 0, high = color.c;
  for (let i = 0; i < 24; i++) { const mid = (low + high) / 2; inGamut({ ...color, c: mid }) ? low = mid : high = mid; }
  return { ...color, c: low };
}

/** hex, rgb(), hsl(), oklch(). Returns { l, c, h } or null. */
export function parse(css) {
  const s = css.trim().toLowerCase();
  let m = s.match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/);
  if (m) { const x = m[1].length === 3 ? [...m[1]].map(d => d + d).join("") : m[1]; return fromLinear([0, 2, 4].map(i => decode(parseInt(x.slice(i, i + 2), 16) / 255))); }
  m = s.match(/^(rgb|hsl|oklch)a?\(([^)]+)\)$/);
  if (!m) return null;
  const parts = m[2].split("/")[0].split(/[\s,]+/).filter(Boolean), n = parts.slice(0, 3).map(parseFloat);
  if (n.length < 3 || n.some(Number.isNaN)) return null;
  if (m[1] === "oklch") return { l: parts[0].endsWith("%") ? n[0] / 100 : n[0], c: parts[1].endsWith("%") ? n[1] * 0.004 : n[1], h: ((n[2] % 360) + 360) % 360 };
  if (m[1] === "rgb") return fromLinear(n.map((v, i) => decode(parts[i].endsWith("%") ? v / 100 : v / 255)));
  const [h, sat, l] = [n[0], n[1] / 100, n[2] / 100], a = sat * Math.min(l, 1 - l);
  return fromLinear([0, 8, 4].map(k => { const t = (k + h / 30) % 12; return decode(l - a * Math.max(-1, Math.min(t - 3, 9 - t, 1))); }));
}
export const css = ({ l, c, h }) => `oklch(${(l * 100).toFixed(1)}% ${c.toFixed(4)} ${h.toFixed(1)})`;
const srgb = color => toLinear(fit(color)).map(v => clamp(v));
const luminance = color => { const [r, g, b] = srgb(color); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
export const contrast = (a, b) => { const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };

// Machado, Oliveira and Fernandes 2009, severity 1.0, linear RGB.
const CVD = {
  protan: [[0.152286, 1.052583, -0.204868], [0.114503, 0.786281, 0.099216], [-0.003882, -0.048116, 1.051998]],
  deutan: [[0.367322, 0.860646, -0.227968], [0.280085, 0.672501, 0.047413], [-0.01182, 0.04294, 0.968881]],
  tritan: [[1.255528, -0.076749, -0.178779], [-0.078411, 0.930809, 0.147602], [0.004733, 0.691367, 0.3039]]
};
const seenAs = (color, kind) => lab(CVD[kind].map(row => clamp(row.reduce((sum, k, i) => sum + k * srgb(color)[i], 0))));
/** Smallest OKLab distance two colours keep under any of the three kinds of colour blindness. */
export const cvdDistance = (a, b) => Math.min(...Object.keys(CVD).map(k => { const [p, q] = [seenAs(a, k), seenAs(b, k)]; return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]); }));

const LIGHT = [0.988, 0.972, 0.945, 0.915, 0.88, 0.835, 0.77, 0.66, null, null, 0.5, 0.27];
const DARK = [0.175, 0.21, 0.25, 0.29, 0.33, 0.385, 0.46, 0.56, null, null, 0.78, 0.94];
const CHROMA = [0.08, 0.15, 0.28, 0.4, 0.5, 0.6, 0.75, 0.9, 1, 1, 0.9, 0.55];
/** Dark yellow reads as mud; pull it toward orange as it gets darker. */
const warmHue = (h, l) => h > 68 && h < 118 && l < 0.72 ? h - (h - 58) * clamp((0.72 - l) / 0.35) : h;

/** 12 steps: 1-2 grounds, 3-5 fills, 6-8 lines, 9-10 solid, 11-12 text. */
export function ladder(seed, dark = false, tint = 1) {
  const step = (l, i) => fit({ l, c: seed.c * CHROMA[i] * tint, h: warmHue(seed.h, l) });
  const solid = clamp(seed.l, dark ? 0.5 : 0.2, dark ? 0.86 : 0.88);
  const steps = (dark ? DARK : LIGHT).map((l, i) => i === 8 ? fit({ ...seed, l: solid, c: seed.c * tint }) : i === 9 ? step(solid + (dark ? 0.05 : -0.05), i) : step(l, i));
  // Text and control lines are moved until they keep the contract, not guessed.
  const reach = (i, on, ratio) => { let guard = 0; while (contrast(steps[i], steps[on]) < ratio && guard++ < 80) steps[i] = step(clamp(steps[i].l + (dark ? 0.006 : -0.006)), i); };
  reach(7, 1, 3); reach(10, 2, 4.5); reach(11, 2, 7);
  return steps;
}
const WHITE = { l: 1, c: 0, h: 0 };
/** Text on a solid: the solid's own darkest shade or white, whichever reads better. */
export function onSolid(solid) {
  const ink = fit({ l: 0.2, c: Math.min(solid.c, 0.05), h: warmHue(solid.h, 0.2) });
  const black = { l: 0.13, c: 0, h: 0 };
  return [WHITE, ink, black].find(c => contrast(c, solid) >= 4.5) ?? [WHITE, black].sort((a, b) => contrast(b, solid) - contrast(a, solid))[0];
}
const STATES = { danger: { l: 0.52, c: 0.19, h: 27 }, warning: { l: 0.8, c: 0.15, h: 78 }, success: { l: 0.63, c: 0.13, h: 162 } };

export const SEMANTIC = {
  "surface": "neutral-1", "surface-raised": "neutral-2", "surface-sunken": "neutral-3", "text": "neutral-12", "text-muted": "neutral-11", "line": "neutral-6", "line-control": "neutral-8",
  "action": "brand-9", "action-hover": "brand-10", "action-pressed": "brand-11", "on-action": "on-brand", "on-action-pressed": "on-brand-pressed", "action-quiet": "brand-3", "action-text": "brand-11", "focus": "brand-11",
  "danger": "danger", "on-danger": "on-danger", "warning": "warning", "on-warning": "on-warning", "success": "success", "on-success": "on-success"
};
const COMPONENT = {
  "button-background": "action", "button-background-hover": "action-hover", "button-background-pressed": "action-pressed", "button-text": "on-action", "button-text-pressed": "on-action-pressed",
  "input-background": "surface", "input-border": "line-control", "input-border-error": "danger", "input-focus-ring": "focus", "link": "action-text", "selection-background": "action-quiet"
};

export function compile(seed, ground = seed) {
  const theme = dark => {
    const brand = ladder(seed, dark), neutral = ladder({ ...ground, c: Math.min(ground.c, ground === seed ? 0.02 : 0.09) }, dark);
    const out = {};
    brand.forEach((c, i) => { out[`brand-${i + 1}`] = c; });
    neutral.forEach((c, i) => { out[`neutral-${i + 1}`] = c; });
    out["on-brand"] = onSolid(brand[8]);
    // Hover may not break the label chosen for rest, so it moves away from it.
    if (contrast(out["on-brand"], brand[9]) < 4.5) out["brand-10"] = fit({ ...brand[8], l: brand[8].l + (out["on-brand"].l > 0.5 ? -0.05 : 0.05) });
    out["on-brand-pressed"] = onSolid(brand[10]);
    for (const [name, c] of Object.entries(STATES)) { const s = fit(dark ? { ...c, l: Math.min(0.86, c.l + 0.08) } : c); out[name] = s; out[`on-${name}`] = onSolid(s); }
    return out;
  };
  return { light: theme(false), dark: theme(true) };
}
export const CONTRACT = [["text", "surface", 7], ["text", "surface-sunken", 7], ["text-muted", "surface", 4.5], ["text-muted", "surface-sunken", 4.5], ["line-control", "surface", 3], ["on-action", "action", 4.5], ["on-action", "action-hover", 4.5], ["on-action-pressed", "action-pressed", 4.5], ["action-text", "surface", 4.5], ["focus", "surface", 3], ["on-danger", "danger", 4.5], ["on-warning", "warning", 4.5], ["on-success", "success", 4.5]];

export function render({ light, dark }) {
  const block = (tokens, pad) => Object.entries(tokens).map(([k, v]) => `${pad}--${k}: ${css(v)};`).join("\n");
  const alias = map => Object.entries(map).map(([k, v]) => k === v ? null : `  --${k}: var(--${v});`).filter(Boolean).join("\n");
  return `/* 1. Primitive: the only layer a rebrand touches. */\n:root {\n  color-scheme: light dark;\n${block(light, "  ")}\n}\n@media (prefers-color-scheme: dark) {\n  :root {\n${block(dark, "    ")}\n  }\n}\n\n/* 2. Semantic: what a colour is for. 3. Component: where it is used. */\n:root {\n${alias(SEMANTIC)}\n\n${alias(COMPONENT)}\n}\n`;
}

/** The brands a sheet knows, and the sheet as one of them sees it. */
export const brandNames = source => [...new Set([...source.matchAll(/\[data-brand=["']?([\w-]+)["']?\]/g)].map(m => m[1]))];
export function forBrand(source, brand) {
  const text = source.replace(/\/\*[\s\S]*?\*\//g, "");
  const applies = head => head.split(",").some(sel => !sel.includes("[data-brand") || (brand && (/\[data-brand\]/.test(sel) || brandNames(sel).includes(brand))));
  const walk = part => { let out = "", at = 0; for (;;) { const open = part.indexOf("{", at); if (open < 0) return out + part.slice(at); let depth = 1, end = open + 1; while (end < part.length && depth) { if (part[end] === "{") depth++; else if (part[end] === "}") depth--; end++; } const head = part.slice(at, open), body = part.slice(open + 1, end - 1); if (/^\s*@(media|supports|layer|container)/.test(head)) out += `${head}{${walk(body)}}\n`; else if (applies(head)) out += `${head.replace(/\[data-brand[^\]]*\]/g, ":root")}{${body}}\n`; at = end; } };
  return walk(text);
}

/** Many brands, one meaning. The first brand is also what a page without a brand gets. */
export function renderBrands(brands) {
  const names = Object.keys(brands), block = (tokens, extra, pad) => [...Object.entries(tokens).map(([k, v]) => `${pad}--${k}: ${css(v)};`), ...Object.entries(extra ?? {}).map(([k, v]) => `${pad}--${k}: ${v};`)].join("\n");
  const parts = names.map((n, i) => { const sel = `${i ? "" : ":root, "}[data-brand="${n}"]`, b = brands[n]; return `${sel} {\n${block(b.light, b.tokens, "  ")}\n}\n@media (prefers-color-scheme: dark) {\n  ${sel} {\n${block(b.dark, null, "    ")}\n  }\n}`; });
  const shared = render({ light: {}, dark: {} }).split("/* 2.")[1].replace(":root {", ":root, [data-brand] {");
  return `/* 1. Primitive: one block per brand. A new brand adds a block and nothing else. */\n:root { color-scheme: light dark; }\n${parts.join("\n\n")}\n\n/* 2.${shared}`;
}

async function advisory() {
  for (const base of [join(process.cwd(), "noop.js")]) try {
    const apca = await import(pathToFileURL(createRequire(base).resolve("apca-w3")).href);
    return (fg, bg) => { const y = c => apca.sRGBtoY(srgb(c).map(v => Math.round(encode(v) * 255))); return Math.round(Math.abs(apca.APCAcontrast(y(fg), y(bg)))); };
  } catch {}
  return null;
}

export function lint(source) {
  const brands = brandNames(source);
  if (brands.length) return brands.flatMap(b => lint(forBrand(source, b)).map(i => ({ ...i, detail: `${b}: ${i.detail}` })));
  const issues = [], add = (level, id, detail) => issues.push({ level, id, detail });
  const found = new Map();
  let dark = false, depth = 0;
  for (const line of source.replace(/\/\*[\s\S]*?\*\//g, "").replace(/([^;{}\s])\s*}/g, "$1;}").replace(/([{};])/g, "$1\n").split("\n")) {
    if (/prefers-color-scheme:\s*dark|\.dark\b|data-theme=["']?dark/.test(line)) { dark = true; depth = 0; }
    const m = line.match(/--([\w-]+)\s*:\s*([^;]+);/);
    if (m && !/var\(|gradient/.test(m[2])) { const color = parse(m[2]); if (color) found.set(`${dark}/${m[1]}`, { name: m[1], raw: m[2].trim(), color, theme: dark ? "dark" : "light" }); }
    if (dark) { depth += (line.match(/{/g) ?? []).length - (line.match(/}/g) ?? []).length; if (depth <= 0 && line.includes("}")) dark = false; }
  }
  const tokens = [...found.values()];
  if (!tokens.length) add("fail", "no-colours", "no literal colour tokens found");
  const other = tokens.filter(t => !t.raw.toLowerCase().startsWith("oklch"));
  if (other.length) add("warn", "not-oklch", `${other.length} token(s), e.g. --${other[0].name}: ${other[0].raw} = ${css(other[0].color)}`);
  for (const t of tokens) {
    const { l, c, h } = t.color;
    if (h > 78 && h < 115 && l > 0.25 && l < 0.55 && c > 0.05) add("warn", "muddy-shadow", `--${t.name} (${t.theme}) is dark yellow; move the hue toward ${Math.round(warmHue(h, l))}`);
    if (t.theme === "dark" && l < 0.02 && /surface|ground|background|bg|-1$/.test(t.name)) add("warn", "pure-black-ground", `--${t.name}: lift it to about 15-18% lightness`);
  }
  for (const theme of ["light", "dark"]) {
    const set = tokens.filter(t => t.theme === theme);
    const state = Object.fromEntries(["danger|error", "success|positive", "warning|caution"].map(words => [words.split("|")[0], set.find(t => new RegExp(`^(?!on-)(.*-)?(${words})(-(9|500|600|solid))?$`).test(t.name))]).filter(([, t]) => t));
    const names = Object.keys(state);
    names.forEach((a, i) => names.slice(i + 1).forEach(b => { const d = cvdDistance(state[a].color, state[b].color); if (d < 0.1) add("fail", "colour-blind-collision", `${theme}: ${a} and ${b} are ${d.toFixed(3)} apart for colour-blind visitors, need 0.1. Separate their lightness`); }));
    // Ladders: any family with 5+ numbered steps.
    const families = {};
    for (const t of set) { const m = t.name.match(/^(.*)-(\d+)$/); if (m) (families[m[1]] ??= []).push([+m[2], t.color]); }
    for (const [name, steps] of Object.entries(families)) {
      if (steps.length < 5) continue;
      const ls = steps.sort((a, b) => a[0] - b[0]).filter(([n]) => !(steps.length === 12 && (n === 9 || n === 10))).map(([, c]) => c.l), deltas = ls.slice(1).map((l, i) => l - ls[i]);
      const way = Math.sign(ls.at(-1) - ls[0]);
      if (deltas.some(d => d * way < -0.005)) add("fail", "ladder-reverses", `${theme}: --${name}-* gets lighter and darker again`);
      if (steps.length !== 12 && Math.max(...deltas.map(Math.abs)) > 3 * [...deltas.map(Math.abs)].sort((a, b) => a - b)[deltas.length >> 1]) add("warn", "ladder-jumps", `${theme}: --${name}-* has one step far larger than the rest`);
    }
  }
  return issues;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const args = parseArgs(process.argv.slice(2)), [command, file] = args._;
  if (command === "build" && args.brands) {
    const stop = why => { console.error(why); process.exit(2); };
    let list; try { list = JSON.parse(readFileSync(args.brands, "utf8")); } catch (e) { stop(`${args.brands}: ${e.message}`); }
    const names = Object.keys(list), brands = {}, keys = n => Object.keys(list[n].tokens ?? {}), all = [...new Set(names.flatMap(keys))];
    if (!names.length) stop("No brand in the file.");
    for (const n of names) {
      const { seed, ground, tokens = {} } = list[n], read = c => parse(String(c)) ?? stop(`${n}: cannot read colour ${c}`);
      if (!/^[a-z][\w-]*$/i.test(n)) stop(`"${n}" cannot be a brand name; use letters, digits and -`);
      if (!seed) stop(`${n}: seed is missing`);
      for (const [k, v] of Object.entries(tokens)) { if (!/^[a-z][\w-]*$/i.test(k) || /[;{}<]/.test(v)) stop(`${n}: cannot write token ${k}`); if (k in SEMANTIC || k in COMPONENT) stop(`${n}: ${k} belongs to the shared layer; a brand may only change primitives and its own values`); }
      brands[n] = { ...compile(read(seed), ground ? read(ground) : undefined), tokens };
    }
    const sheet = renderBrands(brands), log = args.out ? console.log : console.error;
    if (args.out) writeFileSync(args.out, sheet); else console.log(sheet);
    let broken = 0;
    for (const n of names) {
      const rows = ["light", "dark"].flatMap(theme => CONTRACT.map(([fg, bg, need]) => { const of = t => brands[n][theme][SEMANTIC[t] ?? t]; return { what: `${theme} ${fg} on ${bg}`, need, ratio: contrast(of(fg), of(bg)) }; }));
      const low = rows.filter(r => r.ratio < r.need), closest = [...rows].sort((a, b) => a.ratio / a.need - b.ratio / b.need)[0], gap = all.filter(k => !keys(n).includes(k));
      broken += low.length + gap.length;
      log(`  ${low.length || gap.length ? "FAIL" : "ok  "} ${n.padEnd(12)} ${rows.length - low.length} of ${rows.length} pairs hold; closest is ${closest.what}, ${closest.ratio.toFixed(2)}:1 (needs ${closest.need})`);
      for (const r of low) log(`       ${r.what} ${r.ratio.toFixed(2)}:1 (needs ${r.need})`);
      for (const k of gap) log(`       --${k} is missing; it would silently take the value of ${names[0]}`);
    }
    for (const i of lint(sheet)) { if (i.level === "fail") broken++; log(`  ${i.level.toUpperCase()} ${i.id}: ${i.detail}`); }
    process.exitCode = broken ? 1 : 0;
  } else if (command === "build" && args.seed) {
    const seed = parse(args.seed);
    if (!seed) { console.error(`Cannot read colour: ${args.seed}`); process.exit(2); }
    const ground = args.ground ? parse(args.ground) : undefined;
    if (ground === null) { console.error(`Cannot read colour: ${args.ground}`); process.exit(2); }
    const themes = compile(seed, ground), sheet = render(themes), apca = await advisory();
    if (args.out) writeFileSync(args.out, sheet); else console.log(sheet);
    const log = args.out ? console.log : console.error;
    const resolve_ = (theme, name) => themes[theme][SEMANTIC[name] ?? name];
    let broken = 0;
    log(`Seed ${args.seed} = ${css(seed)}${contrast(themes.light["brand-9"], seed) > 1.05 ? `, solid moved to ${css(themes.light["brand-9"])}` : ""}`);
    for (const theme of ["light", "dark"]) for (const [fg, bg, need] of CONTRACT) {
      const [a, b] = [resolve_(theme, fg), resolve_(theme, bg)], ratio = contrast(a, b), ok = ratio >= need;
      if (!ok) broken++;
      log(`  ${ok ? "ok  " : "FAIL"} ${theme.padEnd(5)} ${`${fg} on ${bg}`.padEnd(38)} ${ratio.toFixed(2)}:1 (needs ${need})${apca ? `  Lc ${apca(a, b)}` : ""}`);
    }
    for (const i of lint(sheet)) { if (i.level === "fail") broken++; log(`  ${i.level.toUpperCase()} ${i.id}: ${i.detail}`); }
    if (!apca) log("  APCA values: install apca-w3 in the project to see them. They advise, WCAG decides.");
    process.exitCode = broken ? 1 : 0;
  } else if (command === "lint" && file && existsSync(file)) {
    const issues = lint(readFileSync(file, "utf8")), failed = issues.filter(i => i.level === "fail").length;
    console.log(`Color Lint: ${failed ? "FAIL" : "PASS"}  (${failed} failures, ${issues.length - failed} warnings)`);
    for (const i of issues) console.log(`  ${i.level.toUpperCase()}  ${i.id}: ${i.detail}`);
    process.exitCode = failed ? 1 : 0;
  } else { console.error('Usage: node color.mjs build --seed "<colour>" [--ground "<colour>"] [--out tokens.css] | build --brands brands.json | node color.mjs lint <tokens.css>'); process.exit(2); }
}
