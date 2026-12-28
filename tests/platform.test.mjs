// Honesty, blind walk, brands, token guide, adoption, weight.
import { test } from "node:test";
import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";

const A = resolve(".agents/skills/axiom/scripts"), WORKSHOP = resolve("examples/workshop/index.html");
const fresh = () => mkdtempSync(join(tmpdir(), "axiom-"));
const node = (cwd, script, ...args) => new Promise(done => execFile(process.execPath, [join(A, script), ...args], { cwd }, (error, stdout, stderr) => done({ code: error?.code ?? 0, out: stdout + stderr })));
const put = (dir, name, text) => { mkdirSync(dirname(join(dir, name)), { recursive: true }); writeFileSync(join(dir, name), text); return join(dir, name); };
const run = (name, fn) => test(name, { concurrency: true }, fn);
const html = (body, lang = "en") => `<!doctype html><html lang="${lang}"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Test</title><body>${body}`;
const TIMER = (id, end) => `<p id="${id}"></p><script>{ const end = ${end}, el = document.getElementById("${id}"); const tick = () => { const s = Math.max(0, Math.round((end - Date.now()) / 1000)); el.textContent = "Ends in " + [s / 3600, s / 60 % 60, s % 60].map(n => String(Math.floor(n)).padStart(2, "0")).join(":"); }; tick(); setInterval(tick, 1000); }</script>`;

const traps = {
  "resetting-timer": TIMER("t", "Date.now() + 15 * 60e3"),
  "invented-number": `<p id="n"></p><script>document.getElementById("n").textContent = (3 + Math.floor(Math.random() * 40)) + " people are viewing this"</script>`,
  "preselected-consent": `<label><input type="checkbox" checked> Send me offers and marketing</label>`,
  "preselected-extra": `<label><input type="checkbox" checked> Damage cover, €4.90</label>`,
  "dearer-default": `<label><input type="radio" name="ship"> Standard, €2</label><label><input type="radio" name="ship" checked> Express, €9</label>`,
  "no-refusal": `<div>We use cookies to improve things. <button>Accept all</button></div>`,
  "quiet-refusal": `<div>We use cookies. <button style="padding:16px 40px;background:#063">Accept all</button> <a href="#" style="font-size:11px">Reject all</a></div>`,
  "confirmshaming": `<button>No thanks, I prefer paying full price</button>`,
  "hidden-renewal": `<a href="#">Start your free trial</a>`,
  "back-trap": `<script>history.pushState({}, "", location.href); addEventListener("popstate", () => history.pushState({}, "", location.href))</script><p>Hi</p>`,
  "exit-popup": `<dialog id="d">Wait!</dialog><script>document.addEventListener("mouseleave", () => { const d = document.getElementById("d"); if (!d.open) d.showModal(); })</script>`,
  "unnamed-assistant": `<section class="chat"><p>Hi, I am Mia. Ask me anything.</p><input type="text" aria-label="Message"></section>`,
  "dead-contact": `<p><a href="https://wa.me/905000000000?text=Hi">Write to us</a>, order@shop.example or <a href="tel:+902324410735">call</a></p>`
};
run("every trap is caught in the act, and only that trap", async () => {
  const dir = fresh(), ids = Object.keys(traps);
  for (let i = 0; i < ids.length; i += 3) await Promise.all(ids.slice(i, i + 3).map(async id => {
    const r = await node(dir, "honesty-audit.mjs", put(dir, `${id}.html`, html(traps[id])), "--json"), found = JSON.parse(r.out).issues.map(x => x.id);
    assert.deepEqual(found, [id], id);
  }));
});

run("the gate blocks a lie, and a proof opens it", async () => {
  const dir = fresh(); put(dir, "p.html", html(`<main><h1>Tea</h1><p>Only 3 left</p><script>document.querySelector("p").textContent = "Only " + (1 + Math.floor(Math.random() * 9)) + " left"</script></main>`));
  const row = async (...more) => (await node(dir, "gate.mjs", "p.html", ...more)).out.match(/^ {2}honest .*$/m)[0];
  assert.match(await row(), /blocked/); assert.match(await row("--waive", "invented-number:demo of the check itself"), /pass/);
});

run("an honest page with a real deadline, a clock and choices passes", async () => {
  const dir = fresh(), page = html(`${TIMER("real", Date.now() + 5 * 3600e3)}<p>Open until 18:30:00</p><p>12 rooms, 3 with a balcony</p>
    <label><input type="checkbox"> Send me the newsletter</label><label><input type="checkbox" checked> Remember this device</label>
    <label><input type="radio" name="ship" checked> Pick up, free</label><label><input type="radio" name="ship"> Courier, €6</label>
    <label><input type="radio" name="ride" checked> Car, €20</label><label><input type="radio" name="ride"> Motorbike, €8</label>
    <div>We use cookies for statistics. <button style="width:150px">Reject all</button> <button style="width:150px">Accept all</button></div>
    <a href="#">Start your free trial</a><p>30 days free, then €9 a month. Cancel any time.</p>
    <section class="chat"><p>You are talking to an AI. A person reads along on weekdays.</p><input type="text" aria-label="Message"></section>`);
  const r = await node(dir, "honesty-audit.mjs", put(dir, "ok.html", page), "--report", join(dir, "honesty.md"));
  assert.equal(r.code, 0, r.out); assert.match(r.out, /0 failures, 0 warnings/);
  const report = readFileSync(join(dir, "honesty.md"), "utf8");
  assert.match(report, /not law yet/); assert.equal((report.match(/To be answered/g) ?? []).length, 6);
});

const SHOP = body => html(`<main><h1>Shop</h1>${body}</main>`);
run("listening: a loud page is followed to the end, silence is named", async () => {
  const dir = fresh();
  put(dir, "loud.html", SHOP(`<button onclick="document.getElementById('s').textContent = '1 item in the basket'">Add</button><p id="s" role="status"></p><label>Name <input required></label>`));
  put(dir, "mute.html", SHOP(`<button onclick="document.getElementById('s').textContent = '1 item in the basket'">Add</button><p id="s"></p><button><svg width="20" height="20"></svg></button><button onclick="this.remove()">Close</button>`));
  const loud = await node(dir, "listen.mjs", "loud.html", "--do", "heading; button:Add; press; field:Name; type:Ada");
  assert.equal(loud.code, 0, loud.out); assert.match(loud.out, /heading 1, "Shop"/); assert.match(loud.out, /announced: 1 item in the basket/); assert.match(loud.out, /required/); assert.match(loud.out, /contains "Ada"/);
  const mute = await node(dir, "listen.mjs", "mute.html", "--do", "button:Add; press; button; button:Close; press; link:Help");
  assert.equal(mute.code, 1); for (const heard of [/SILENCE, but the page changed/, /WITHOUT A NAME/, /is gone, and focus with it/, /no link "Help" here/]) assert.match(mute.out, heard);
  assert.equal((await node(dir, "listen.mjs", "mute.html", "--do", "dance")).code, 2);
});

const BRANDS = { north: { seed: "#1f6f5c", ground: "#c7e4e9", tokens: { radius: "2px" } }, south: { seed: "#ef5d17", tokens: { radius: "18px" } }, night: { seed: "#ffd400", ground: "#222244", tokens: { radius: "0px" } } };
run("brands share one meaning layer, hold every pair, and really switch in a browser", async () => {
  const dir = fresh();
  put(dir, "brands.json", JSON.stringify(BRANDS));
  const built = await node(dir, "color.mjs", "build", "--brands", "brands.json", "--out", "tokens.css");
  assert.equal(built.code, 0, built.out); assert.equal((built.out.match(/26 of 26 pairs hold/g) ?? []).length, 3);
  assert.equal((await node(dir, "color.mjs", "lint", "tokens.css")).code, 0);
  assert.equal((readFileSync(join(dir, "tokens.css"), "utf8").match(/--action:/g) ?? []).length, 1, "a brand must not repeat the meaning layer");
  const { requirePlaywright } = await import("../.agents/skills/axiom/scripts/browser.mjs"), browser = await requirePlaywright().launch();
  try {
    const page = await browser.newPage({ colorScheme: "dark" }), look = () => page.evaluate(() => ["html", "section"].map(s => { const c = getComputedStyle(document.querySelector(s)); return [c.getPropertyValue("--action"), c.getPropertyValue("--surface"), c.getPropertyValue("--radius")].join(); }));
    await page.setContent(`<html data-brand="south"><style>${readFileSync(join(dir, "tokens.css"), "utf8")}</style><section data-brand="night">x</section>`);
    const [south, night] = await look();
    await page.evaluate(() => document.documentElement.removeAttribute("data-brand"));
    const [none] = await look();
    assert.ok(south.endsWith("18px") && night.endsWith("0px") && none.endsWith("2px")); assert.equal(new Set([south, night, none].map(v => v.split(",")[0])).size, 3);
    await page.emulateMedia({ colorScheme: "light" }); assert.notEqual((await look())[1], night, "a brand inside a page has its own dark theme");
  } finally { await browser.close(); }
  put(dir, "gap.json", JSON.stringify({ a: BRANDS.north, b: { seed: "#ef5d17" } }));
  const gap = await node(dir, "color.mjs", "build", "--brands", "gap.json", "--out", "x.css"); assert.equal(gap.code, 1); assert.match(gap.out, /--radius is missing/);
  put(dir, "deep.json", JSON.stringify({ a: { seed: "#ef5d17", tokens: { action: "red" } } }));
  assert.equal((await node(dir, "color.mjs", "build", "--brands", "deep.json", "--out", "y.css")).code, 2);
  assert.equal((await node(dir, "tokens.mjs", "export", "tokens.css", "--out", "d")).code, 0);
  const resolver = JSON.parse(readFileSync(join(dir, "d/tokens.resolver.json"), "utf8")); assert.equal(resolver.version, "2025.10");
  for (const [look, [{ $ref }]] of Object.entries(resolver.modifiers.look.contexts)) { const r = await node(dir, "tokens.mjs", "drift", "tokens.css", `d/${$ref}`, "--brand", look.split(".")[0], "--theme", look.split(".")[1]); assert.equal(r.code, 0, `${look}\n${r.out}`); }
});

run("the token guide explains, keeps notes, and notices when it is stale", async () => {
  const dir = fresh();
  put(dir, "tokens.css", ":root{\n  --ink: #1d292b; /* all text */\n  --paper: #ffffff;\n  --gap: 12px; /* between cards */\n  --glow: #ffee00; /* proposed: sale badges */\n  --old: #333333; /* deprecated, use --ink */\n}\n");
  assert.equal((await node(dir, "tokens.mjs", "guide", "tokens.css", "--check", "tokens.md")).code, 1, "missing");
  const r = await node(dir, "tokens.mjs", "guide", "tokens.css", "--out", "tokens.md"), page = readFileSync(join(dir, "tokens.md"), "utf8");
  assert.match(r.out, /1 token\(s\) have no description/);
  for (const line of [/`--ink` \| all text/, /`--gap` \| 12px \| between cards/, /`--glow` \| sale badges \(proposed, do not use yet\)/, /`--old`, use `--ink`/]) assert.match(page, line);
  assert.equal((await node(dir, "tokens.mjs", "guide", "tokens.css", "--check", "tokens.md")).code, 0);
  assert.equal((await node(dir, "tokens.mjs", "export", "tokens.css", "--out", "d")).code, 0);
  const tree = JSON.parse(readFileSync(join(dir, "d/light.tokens.json"), "utf8")), own = "io.github.dakazux.axiom";
  assert.equal(tree.ink.$description, "all text"); assert.equal(tree.glow.$extensions[own].status, "proposed"); assert.equal(tree.old.$deprecated, "Use ink"); assert.equal(tree.old.$extensions[own].supersededBy, "ink");
  put(dir, "src/a.css", "a{color:var(--old);background:var(--glow)}");
  const c = await node(dir, "tokens.mjs", "check", "tokens.css", "--src", "src"); assert.match(c.out, /deprecated-use/); assert.match(c.out, /proposed-use/);
  put(dir, "tokens.css", ":root{--ink:#000}"); assert.equal((await node(dir, "tokens.mjs", "guide", "tokens.css", "--check", "tokens.md")).code, 1, "stale");
});

run("token use: counts what is real and catches invented names", async () => {
  const dir = fresh();
  put(dir, "tokens.css", ":root{--ink:#1d292b;--accent:#ef5d17;--gap:12px}");
  put(dir, "good/a.css", "#add{color:var(--ink)} .b{background:var(--accent);gap:var(--gap)} .c{--own:2px;margin:var(--own)} .d{fill:url(#abc123)}");
  put(dir, "good/b.jsx", 'export const A = () => <a href="#fade">#123456 is an order number</a>;');
  put(dir, "wild/a.css", ".a{color:#1d292b;background:#00ff88;border-color:var(--ink)} .b{--accent:#aa0000;color:var(--color-primary-600)}");
  put(dir, "wild/b.tsx", 'export const B = () => <p style={{ color: "#ef5d17" }} className="bg-[#ff0000]" />;');
  const r = await node(dir, "tokens.mjs", "use", "tokens.css", "--src", "good", "--src", "wild", "--json"), [good, wild] = JSON.parse(r.out).rows;
  assert.equal(r.code, 1); assert.equal(good.reach, 100); assert.equal(good.raw, 0); assert.deepEqual(good.invented, {});
  assert.deepEqual(Object.keys(wild.invented), ["color-primary-600"]); assert.deepEqual(wild.changed, { accent: 1 }); assert.equal(wild.twins, 2); assert.equal(wild.raw, 5);
  assert.equal((await node(dir, "tokens.mjs", "use", "tokens.css", "--src", "good", "--min", "90")).code, 0);
});

run("weight: a broken promise fails, and grams follow the published model", async () => {
  const { grams } = await import("../.agents/skills/axiom/scripts/vitals-audit.mjs"), dir = fresh();
  assert.equal(grams(1e6).toFixed(4), "0.1482", "same as @tgwf/co2, model swd 4, for 1 MB");
  put(dir, "heavy.html", html(`<h1>Hi</h1><script>/*${"x".repeat(60_000)}*/</script>`));
  const kept = await node(dir, "vitals-audit.mjs", "heavy.html", "--budget", "page=100"), broken = await node(dir, "vitals-audit.mjs", "heavy.html", "--budget", "page=20");
  assert.equal(kept.code, 0, kept.out); assert.match(kept.out, /g CO2e a first visit \(estimate\)/);
  assert.equal(broken.code, 1); assert.match(broken.out, /page-budget: 59KB, promised 20KB/);
});

run("a page with a strict security policy can still be audited", async () => {
  const dir = fresh();
  put(dir, "app.css", "body{margin:0;font:18px/1.5 Georgia,serif;color:#1d292b;background:#fff}main{padding:24px}button{font:inherit;min-height:48px;padding:0 20px}.bar{position:fixed;left:0;right:0;bottom:0;padding:8px 24px;background:#fff}");
  put(dir, "app.js", 'document.querySelector("button").onclick = () => { document.querySelector("[role=status]").textContent = "Saved"; };');
  put(dir, "p.html", `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'self'; script-src 'self'; font-src 'self'; img-src 'self'"><title>Strict</title><link rel="stylesheet" href="app.css"></head><body><main><h1>Strict</h1>${"<p>Nothing here may load or run unless it comes from this folder.</p>".repeat(24)}<p role="status"></p></main><div class="bar"><button>Save</button></div><script src="app.js"></script></body></html>`);
  const jobs = [["access-audit.mjs", "p.html"], ["mobile-audit.mjs", "p.html", "--shots", "shots"], ["craft-audit.mjs", "p.html"], ["tell-score.mjs", "p.html"], ["vitals-audit.mjs", "p.html"], ["honesty-audit.mjs", "p.html"], ["listen.mjs", "p.html", "--do", "button:Save; press"]];
  for (const [i, r] of (await Promise.all(jobs.map(j => node(dir, ...j)))).entries()) { assert.notEqual(r.code, 2, `${jobs[i][0]}\n${r.out}`); assert.doesNotMatch(r.out, /Refused to|violates the following|^\s+at /m, jobs[i][0]); }
});

run("phones open links with browser bars: what disappears there is named", async () => {
  const dir = fresh(), body = '<main><p class="offer">Rent half a shelf in our kiln</p><h1>They fit</h1><button>Book</button></main>';
  put(dir, "sheds.html", html(`<style>@media (max-height:700px){.offer{display:none}}</style>${body}`)); put(dir, "keeps.html", html(body));
  const [sheds, keeps] = await Promise.all(["sheds.html", "keeps.html"].map(f => node(dir, "mobile-audit.mjs", f, "--shots", `shots-${f}`)));
  assert.match(sheds.out, /hidden-by-browser-bars.*Rent half a shelf/); assert.doesNotMatch(keeps.out, /hidden-by-browser-bars/);
  assert.ok(readFileSync(join(dir, "shots-keeps.html/mobile-first-screen-bars.png")).length > 1000);
});

run("text in a closed fold is not on top of anything", async () => {
  const dir = fresh();
  put(dir, "fold.html", html(`<main><details><summary>Show as a table</summary>${"<p>From the island at nine</p>".repeat(6)}</details><h1 style="margin:0">Drive on board</h1><p>Two fields and a button.</p></main>`));
  assert.doesNotMatch((await node(dir, "mobile-audit.mjs", "fold.html")).out, /text-overlap/);
});

run("a page that lays itself out in script gets a moment after a resize", async () => {
  const dir = fresh();
  put(dir, "late.html", html(`<main><h1>Late</h1><div id="w" style="height:40px;background:#dde"></div></main><script>const fit = () => { document.getElementById("w").style.width = document.documentElement.clientWidth - 40 + "px"; }; fit(); addEventListener("resize", () => setTimeout(fit, 120));</script>`));
  assert.doesNotMatch((await node(dir, "mobile-audit.mjs", "late.html")).out, /overflow/);
  put(dir, "wide.html", html(`<main><h1>Wide</h1><div style="height:40px;width:380px;background:#dde"></div></main>`));
  assert.match((await node(dir, "mobile-audit.mjs", "wide.html")).out, /horizontal-overflow/, "a real overflow is still found");
});
