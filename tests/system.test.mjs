import { test } from "node:test";
import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { compile, render, lint, parse, contrast, css } from "../.agents/skills/axiom/scripts/color.mjs";

const A = resolve(".agents/skills/axiom/scripts"), tmp = mkdtempSync(join(tmpdir(), "axiom-"));
const node = (script, ...args) => new Promise(done => execFile(process.execPath, [join(A, script), ...args], { cwd: tmp }, (error, stdout, stderr) => done({ code: error?.code ?? 0, out: stdout + stderr })));

test("colour parsing matches known values", () => {
  assert.equal(css(parse("hsl(60 100% 50%)")).slice(0, 11), "oklch(96.8%");
  assert.equal(css(parse("hsl(240 100% 50%)")).slice(0, 11), "oklch(45.2%");
  assert.ok(Math.abs(contrast(parse("#767676"), parse("#fff")) - 4.54) < 0.01);
  assert.equal(parse("rebeccapurple"), null);
});

test("every seed keeps the contrast contract in both themes", async () => {
  const seeds = ["#1f6f5c", "#ffd400", "#e4002b", "#0b1b3a", "#808080", "#ffffff", "#000000", "#00ff00", "#0000ff", "#ff00ff"];
  const results = await Promise.all(seeds.map(s => node("color.mjs", "build", "--seed", s, "--out", join(tmp, `${s.slice(1)}.css`))));
  results.forEach((r, i) => assert.equal(r.code, 0, `${seeds[i]}\n${r.out}`));
});

test("a rebrand changes primitives only", () => {
  const upper = s => render(compile(parse(s))).split("/* 2. Semantic")[1];
  assert.equal(upper("#1f6f5c"), upper("#e4002b"));
});

test("the four colour faults are found", () => {
  const ids = source => lint(source).map(i => i.id);
  assert.ok(ids(":root{\n--danger: oklch(60% 0.18 27);\n--success: oklch(60% 0.15 145);\n}").includes("colour-blind-collision"));
  assert.ok(ids(":root{\n--amber-700: oklch(45% 0.1 95);\n}").includes("muddy-shadow"));
  assert.ok(ids("@media (prefers-color-scheme: dark) {\n:root {\n--surface: #000;\n}\n}").includes("pure-black-ground"));
  assert.ok(ids([90, 80, 85, 60, 50].map((l, i) => `--b-${i + 1}: oklch(${l}% 0.1 200);`).join("\n")).includes("ladder-reverses"));
});

test("craft audit reads type, language and honesty from the page", async () => {
  const file = join(tmp, "craft.html");
  const long = "Bu satır okurun gözünü yoracak kadar uzun tutuldu ve hiç bölünmeden ekranın bir ucundan öbür ucuna gider. ".repeat(6);
  writeFileSync(file, `<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width"><style>p{line-height:1.1;font-size:16px}.nav{display:flex;width:340px;white-space:nowrap}</style><h1>Sigorta</h1><p>${long}</p><div class=nav>Randevu Hizmetler Fiyatlar İletişim Adres Saatler</div><label><input type=checkbox checked> Kampanya e-postaları gönderin</label><button>No thanks, I hate saving money</button>`);
  const r = await node("craft-audit.mjs", file, "--json"), ids = JSON.parse(r.out).issues.map(i => i.id);
  assert.equal(r.code, 1);
  for (const id of ["line-too-long", "leading-tight", "lang-missing", "preselected-consent", "confirmshaming", "long-text-overflow"]) assert.ok(ids.includes(id), `${id} not in ${ids}`);
});

test("memory follows decisions in both directions", async () => {
  const add = (...a) => node("memory.mjs", "add", ...a);
  await add("brand.accent", "--value", "brick", "--why", "the wall");
  await add("component.button", "--value", "solid", "--why", "one action", "--on", "brand.accent");
  assert.equal((await add("type.display", "--value", "x", "--why", "y", "--on", "brand.nothing")).code, 2);
  assert.match((await add("brand.accent", "--value", "slate", "--why", "client asked", "--type", "Correction")).out, /brick -> slate[\s\S]*component\.button/);
  assert.match((await node("memory.mjs", "recall", "component.button")).out, /Rests on:\n {2}brand\.accent = slate/);
  assert.match((await node("memory.mjs", "recall", "brand.accent")).out, /Changing it affects:[\s\S]*Earlier: brick/);
});
