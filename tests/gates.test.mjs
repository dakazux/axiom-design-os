import { test } from "node:test";
import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { mkdtempSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

const A = resolve(".agents/skills/axiom/scripts"), M = resolve(".agents/skills/axiom-effect-research/scripts");
const tmp = mkdtempSync(join(tmpdir(), "axiom-"));
const node = (script, ...args) => new Promise(done => execFile(process.execPath, [script, ...args], { cwd: tmp }, (error, stdout, stderr) => done({ code: error?.code ?? 0, out: stdout + stderr })));
let n = 0;
const page = (css, body, head = '<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">') => {
  const file = join(tmp, `p${n++}.html`);
  writeFileSync(file, `<!doctype html><html lang="en"><meta charset="utf-8">${head}<style>${css}</style><body>${body}`);
  return file;
};
const tells = async file => { const r = await node(join(A, "tell-score.mjs"), file, "--json"); const d = JSON.parse(r.out); return { ...d, code: r.code, ids: d.hits.map(h => h.id) }; };
const mobile = async file => { const r = await node(join(A, "mobile-audit.mjs"), file, "--json"); return { code: r.code, ids: JSON.parse(r.out).issues.map(i => i.id) }; };
const run = (name, fn) => test(name, { concurrency: true }, fn);
const bad = resolve("examples/bad.html");

run("textbook slop is hard blocked", async () => {
  const r = await tells(bad);
  assert.equal(r.code, 31);
  for (const id of ["violet-gradient", "gradient-text", "card-trio", "glow-cta", "vague-headline"]) assert.ok(r.ids.includes(id), id);
});

run("unused craft CSS does not buy a better score", async () => {
  const file = join(tmp, "gamed.html");
  writeFileSync(file, readFileSync(bad, "utf8").replace("</style>", ":root{--radius-sm:4px}h2{letter-spacing:-0.02em}@media (prefers-reduced-motion: reduce){}</style>").replace("<body>", '<body><i aria-live="polite"></i>'));
  assert.equal((await tells(file)).score, (await tells(bad)).score);
});

run("external stylesheets are seen, with and without a browser", async () => {
  const [, css] = readFileSync(bad, "utf8").match(/<style>([\s\S]*)<\/style>/);
  writeFileSync(join(tmp, "app.css"), css);
  const file = join(tmp, "external.html");
  writeFileSync(file, readFileSync(bad, "utf8").replace(/<style>[\s\S]*<\/style>/, '<link rel="stylesheet" href="app.css">'));
  assert.equal((await tells(file)).code, 31);
  assert.equal((await node(join(A, "tell-score.mjs"), file, "--static")).code, 31);
});

run("static mode never passes a page", async () => {
  const r = await node(join(A, "tell-score.mjs"), page("body{font-family:Georgia}", "<h1>Bread on Tuesdays</h1>"), "--static");
  assert.equal(r.code, 3);
});

run("a plain, specific page is left alone", async () => {
  const r = await tells(page("body{background:#c8d3cf;color:#12201c;font:18px/1.5 Georgia}h1{font:700 64px/1 Rockwell,serif}img{width:40px}", "<main><h1>Bread on Tuesdays and Fridays</h1><p>We bake 140 loaves. When they are gone we close.</p><ul><li>Rye, 3 days old, 6.20</li><li>White tin, 4.80</li><li>Seeded, not on Friday, 5.60</li></ul><a href='#x'>Reserve a loaf</a></main>"));
  assert.deepEqual(r.ids, []);
});

run("second-wave tells are caught too", async () => {
  const cream = await tells(page("body{background:#faf6ef;color:#222;font-family:Georgia}a{display:inline-block;padding:14px 20px;background:#c2623f;color:#fff}h1{font-family:Fraunces,serif}", "<h1>Slow mornings</h1><a href='#'>Visit us</a>"));
  assert.ok(cream.ids.includes("cream-terracotta") && cream.ids.includes("stock-serif"));
  const neon = await tells(page("body{background:#0a0a0b;color:#eee}a{color:#4ade80;padding:10px;box-shadow:0 0 40px #4ade80}", "<h1>Logs</h1><a href='#'>Open</a>"));
  assert.ok(neon.ids.includes("neon-dark"));
  const copy = await tells(page("", "<h1>Kargo takibi</h1><p>No spreadsheets. No meetings. Just shipping.</p>"));
  assert.ok(copy.ids.includes("staccato-copy"));
  const turkish = await tells(page("", "<h1>İşinizi dönüştürün</h1>"));
  assert.ok(turkish.ids.includes("vague-headline"));
  const reveal = await tells(page("section{opacity:0;transform:translateY(24px);height:300px}", "<h1>x</h1>" + "<section>a</section>".repeat(5)));
  assert.ok(reveal.ids.includes("uniform-reveal"));
});

run("waivers need a reason and stay visible", async () => {
  assert.equal((await node(join(A, "tell-score.mjs"), bad, "--waive", "glass")).code, 2);
  const r = await node(join(A, "tell-score.mjs"), bad, "--waive", "glass:client brand film");
  assert.match(r.out, /waived.*client brand film/);
});

run("mobile audit finds what breaks in a hand", async () => {
  const r = await mobile(page("body{margin:0}.w{width:700px}.t a{display:inline-block;width:16px;height:16px}input{font-size:14px}.f{position:fixed;bottom:0;left:0;right:0;height:50px}.g{color:#999;background:#fff}.v{height:100vh}.h:hover{color:red}",
    "<div class=w>wide</div><div class=t><a href=#>a</a><a href=#>b</a></div><input name=email><div class=f>bar</div><p class=g>faint</p><div class=v></div><a class=h href=#>hover</a>", '<meta name="viewport" content="width=device-width, user-scalable=no">'));
  assert.equal(r.code, 1);
  for (const id of ["zoom-blocked", "horizontal-overflow", "target-under-24px", "ios-focus-zoom", "field-without-label", "safe-area", "contrast", "100vh", "sticky-hover", "wrong-keyboard"]) assert.ok(r.ids.includes(id), `${id} not in ${r.ids}`);
});

run("motion audit fails layout animation, ignored reduced motion and script-only text", async () => {
  const file = page("@keyframes a{to{width:300px;transform:translateX(9px)}}.a{animation:a 900ms infinite;width:100px;height:40px}.h{opacity:0}", "<div class=a></div><p class=h>only with script</p>");
  const r = await node(join(M, "motion-audit.mjs"), "--url", file);
  assert.equal(r.code, 1);
  for (const id of ["layout-animation", "reduced-motion", "hidden-without-js", "infinite-loop"]) assert.ok(r.out.includes(id), id);
});

run("motion audit compares the spec with the browser", async () => {
  const file = page("button{height:50px;transition:transform 600ms ease-out}button.on{transform:scale(2)}@media (prefers-reduced-motion:reduce){button{transition:none}}", "<button onclick=\"this.classList.toggle('on')\">go</button>");
  const effect = { name: "grow", signature: true, selector: "button", trigger: "click", durationMs: 600, easing: "ease-out", interrupt: "reverse", exit: "reverse", reducedMotion: "instant", stagger: "none", touch: "tap" };
  const check = async (name, change) => { const path = join(tmp, name); writeFileSync(path, JSON.stringify({ effects: [{ ...effect, ...change }] })); return node(join(M, "motion-audit.mjs"), file, "--spec", path); };
  const [good, slow, none] = await Promise.all([check("a.json", {}), check("b.json", { durationMs: 200 }), check("c.json", { signature: false, touch: undefined })]);
  assert.doesNotMatch(good.out, /spec-/);
  assert.match(slow.out, /spec-drift.*200ms, browser 600ms/);
  assert.match(none.out, /signature-count/); assert.match(none.out, /spec-incomplete/);
});

run("deals are repeatable by seed, never share a card, and avoid recent ones", async () => {
  const deal = async (...a) => JSON.parse((await node(join(A, "deal.mjs"), "--json", ...a)).out);
  for (const register of ["cinematic", "editorial", "instrumental", "minimal"]) {
    const [a, b] = [await deal("--register", register, "--seed", "42"), await deal("--register", register, "--seed", "42")];
    assert.deepEqual(a, b);
    const cards = a.hands.flatMap(h => Object.entries(h).map(([k, v]) => `${k}:${v.id}`));
    assert.equal(new Set(cards).size, 18, register);
  }
  const compositions = d => d.hands.map(h => h.composition.id);
  const first = await deal("--register", "cinematic"), second = await deal("--register", "cinematic");
  assert.equal(new Set([...compositions(first), ...compositions(second)]).size, 6);
});

test("deck only names recipes that exist", () => {
  const files = readdirSync(resolve(M, "../effects"));
  for (const [, file] of readFileSync(join(A, "deal.mjs"), "utf8").matchAll(/effects\/([\w-]+\.html)/g)) assert.ok(files.includes(file), file);
});

run("motion audit really scrolls the phone, and says so when it cannot", async () => {
  const report = async file => { const out = join(tmp, `m${n++}.json`); await node(join(M, "motion-audit.mjs"), file, "--out", out); return JSON.parse(readFileSync(out, "utf8")); };
  const [free, trapped] = await Promise.all([report(page("body{height:5000px}", "<h1>a</h1>")), report(page("body{height:5000px;touch-action:none}", "<h1>a</h1>"))]);
  assert.ok(free.profiles.mobile.travel > 1000 && free.profiles.desktop.travel > 1000, JSON.stringify(free.profiles));
  assert.ok(trapped.issues.some(i => i.id === "scroll-blocked"));
});

run("text over text blocks, a cut word warns, tight headlines do neither", async () => {
  const over = await mobile(page("h1{font-size:60px;margin:0}p{margin-top:-50px}", "<h1>Kaçta</h1><p>Hazır olunca</p>"));
  assert.ok(over.ids.includes("text-overlap"));
  const cut = await mobile(page("div{width:120px;overflow:hidden;white-space:nowrap}", "<div><span>Bisikletin etiketi burada</span></div>"));
  assert.ok(cut.ids.includes("text-cut"));
  const fine = await mobile(page("h1{font-size:72px;line-height:.86;margin:0}p{margin:4px 0}", "<h1>Ne bozuldu şimdi</h1><p>Satıra dokun</p>"));
  assert.deepEqual(fine.ids.filter(i => i.startsWith("text-")), []);
});

run("a finger on a word must choose that word", async () => {
  const foods = ["onion", "bread", "carrot", "melon"].map(f => `<li><a href="#${f}"><span>${f}</span></a></li>`).join("");
  const list = "ul{list-style:none;margin:0;padding:0}li{height:58px}a{display:block;height:58px;color:#111;text-decoration:none}span{font:900 96px/58px serif}";
  const wrong = await node(join(A, "mobile-audit.mjs"), page(list, `<h1>Cut</h1><ul>${foods}</ul>`));
  assert.equal(wrong.code, 1); assert.match(wrong.out, /wrong-target: 3x a finger on "onion" takes "bread"/, "tall letters reach into the next row");
  const row = await mobile(page(`${list}a>*{pointer-events:none}`, `<h1>Cut</h1><ul>${foods}</ul>`)); assert.ok(!row.ids.includes("wrong-target"), "the row takes the touch");
});

run("covered controls warn; skip links, chips, whole-card links and doubles are fine", async () => {
  const lid = await node(join(A, "mobile-audit.mjs"), page(".g{position:fixed;inset:0}", '<h1>Book</h1><p><a href="#a">Reserve a place</a></p><div class="g"></div>')); assert.match(lid.out, /covered-control: "Reserve a place" under <div class="g">/);
  const fine = await mobile(page(".skip:not(:focus){position:absolute;clip-path:inset(50%);width:1px;height:1px;overflow:hidden}.chip input{position:absolute;opacity:0}.chip span{display:inline-block;padding:14px}article{position:relative}article a::after{content:'';position:absolute;inset:0}article button{position:relative;z-index:1;min-height:44px}.twin{position:relative}.twin a{display:block;padding:12px}.twin div{position:absolute;inset:0}",
    '<a class="skip" href="#m">Skip to the list</a><h1 id="m">Kiln</h1><label class="chip"><input type="radio" name="s"><span>Small shelf</span></label><label class="chip"><input type="radio" name="s"><span>Large shelf</span></label><article><h2><a href="#b">Bowls</a></h2><p>Up to 20 cm</p><button>Keep</button></article><div class="twin"><a href="#c">Cups</a><div><a href="#c">Cups</a></div></div>'));
  assert.deepEqual(fine.ids.filter(i => /wrong-target|covered-control/.test(i)), []);
});

run("text hidden by a scrolling window is not a collision", async () => {
  const r = await mobile(page(".w{overflow:hidden;height:60px}.w p{margin:0;transform:translateY(-50px)}h1{font-size:40px;margin:0}", "<h1>Saatini seç</h1><div class=w><p>İş fişi</p></div>"));
  assert.ok(!r.ids.includes("text-overlap"));
});

run("dialogs are opened and audited, local stylesheets can be read", async () => {
  writeFileSync(join(tmp, "bar.css"), ".bar{position:fixed;bottom:0;left:0;right:0;height:60px;padding-bottom:env(safe-area-inset-bottom)}dialog input{font-size:13px}");
  const file = page("", '<link rel="stylesheet" href="bar.css"><h1>Fiş</h1><div class="bar">Saat seç</div><dialog id="fis"><input name="ad"></dialog>');
  const r = await node(join(A, "mobile-audit.mjs"), file);
  assert.match(r.out, /ios-focus-zoom: with dialog#fis open/);
  assert.doesNotMatch(r.out, /safe-area|unreadable-css/);
});

run("a page that only breaks between phone and desktop is caught", async () => {
  const css = "body{margin:16px;font:17px/1.5 Georgia,serif}@media(min-width:860px) and (max-width:1100px){main{width:1200px}}", body = "<main><h1>Four tables left</h1><p>Come before eight.</p></main>";
  assert.ok((await mobile(page(css, body))).ids.includes("horizontal-overflow"));
  assert.deepEqual((await mobile(page(css.replace("1200px", "auto"), body))).ids, []);
});

run("every screen lands on two sheets", async () => {
  const file = page("body{margin:16px;font:17px/1.5 Georgia,serif}main{height:2600px}", "<main><h1>Four tables left</h1><p>Come before eight.</p></main>"), dir = join(tmp, "sheets");
  const { screenshots } = JSON.parse((await node(join(A, "mobile-audit.mjs"), file, "--shots", dir, "--json")).out);
  assert.deepEqual(screenshots.slice(0, 2).map(f => f.split(/[\\/]/).pop()).sort(), ["sheet-phone.png", "sheet-wide.png"]);
  for (const name of ["sheet-phone.png", "sheet-wide.png", "mobile-screen-3.png"]) assert.ok(readdirSync(dir).includes(name), name);
});
