// Motion characters, and what the audit says about a page as a performance.
import { test, after } from "node:test";
import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { CHARACTERS, build, spring, toCss } from "../.agents/skills/axiom-effect-research/scripts/motion.mjs";
import { decoder, descend, loudness, opening, vocabulary } from "../.agents/skills/axiom-effect-research/scripts/choreography.mjs";
import { requirePlaywright, toUrl } from "../.agents/skills/axiom-effect-research/scripts/browser.mjs";

const browser = await requirePlaywright().launch(); after(() => browser.close());
const read = await decoder(browser), dir = mkdtempSync(join(tmpdir(), "axiom-")), run = (name, fn) => test(name, { concurrency: true }, fn);
const node = (...args) => new Promise(done => execFile(process.execPath, args, { cwd: dir }, (e, out, err) => done({ code: e?.code ?? 0, out: out + err })));
const page = (name, css, body) => { const f = join(dir, `${name}.html`); writeFileSync(f, `<!doctype html><html lang="en"><meta name="viewport" content="width=device-width"><title>${name}</title><style>body{margin:0;font:18px sans-serif}${css}</style><body>${body}`); return toUrl(f); };

run("every character gives a usable set, whatever the weight", () => {
  for (const name of Object.keys(CHARACTERS)) for (const weight of [0.5, 1, 2]) {
    const m = build(name, weight), points = m.spring.match(/[\d.]+ [\d.]+%/g).map(p => parseFloat(p));
    assert.ok(m.press <= 100 && m.quick <= 200, `${name}: feedback stays quick`); assert.ok(m.exit < m.move && m.scene <= 1300 && m.springMs <= 1500, JSON.stringify(m));
    assert.equal(points[0], 0); assert.equal(points.at(-1), 1); assert.ok(Math.max(...points) < 1.2, `${name} ${Math.max(...points)}`); assert.ok(points.length < 24);
  }
  assert.equal(build("lüks").character, "heavy"); assert.equal(build("premium"), null);
});

run("a bouncy spring overshoots, a stiff one does not", () => {
  const top = b => Math.max(...spring(400, b).curve.match(/[\d.]+ [\d.]+%/g).map(parseFloat));
  assert.ok(top(0.5) > 1.1); assert.ok(top(0) <= 1.001);
});

run("tokens reach the browser, reduced motion sets them all to zero", async () => {
  writeFileSync(join(dir, "motion.css"), toCss(build("playful", 1.3)));
  const values = async options => { const p = await browser.newPage(options); await p.setContent(`<style>${readFileSync(join(dir, "motion.css"), "utf8")} i{transition:transform var(--motion-spring-time) var(--ease-spring)}</style><i>x</i>`); return p.evaluate(() => { const s = getComputedStyle(document.querySelector("i")); return [parseFloat(s.transitionDuration), s.transitionTimingFunction.slice(0, 7)]; }); };
  const [on, off] = await Promise.all([values({}), values({ reducedMotion: "reduce" })]);
  assert.ok(on[0] > 0.2); assert.equal(on[1], "linear("); assert.equal(off[0], 0);
});

run("pinned scrolling with nothing in it is found, a real story is not", async () => {
  const pin = css => `.p{height:480vh}.s{position:sticky;top:0;height:100vh;background:#246;color:#fff;display:grid;place-items:center}${css}`, body = "<h1>Top</h1><div class=p><div class=s><p>Pinned</p></div></div>";
  const [dead, story] = await Promise.all([descend(browser, await page("dead", pin(""), body), read), descend(browser, await page("story", pin(".p{view-timeline:--p}.s{animation:c linear both;animation-timeline:--p;animation-range:contain}@keyframes c{to{background:#fda}}"), body), read)]);
  assert.ok(dead.dead >= 3, JSON.stringify(dead)); assert.equal(story.dead, 0, JSON.stringify(story));
});

run("a wobbling dot is quiet, a camera is not", async () => {
  const url = await page("tap", ".d{position:absolute;top:300px;left:60px;width:24px;height:24px;background:#c30;transition:transform .3s}.on .d{transform:translateX(9px)}.b{position:absolute;inset:0;z-index:-1;background:repeating-linear-gradient(45deg,#234 0 30px,#edc 30px 60px);transition:transform .3s}.near .b{transform:scale(2)}", "<h1>Bike</h1><button id=a onclick=\"document.body.classList.toggle('on')\">a</button><button id=c onclick=\"document.body.classList.toggle('near')\">c</button><i class=d></i><i class=b></i>");
  const tap = id => loudness(browser, url, { selector: ".d", trigger: "click", triggerSelector: id, durationMs: 300 }, read);
  const [quiet, loud] = await Promise.all([tap("#a"), tap("#c")]);
  assert.ok(quiet < 0.12, String(quiet)); assert.ok(loud > 0.3, String(loud));
  assert.equal(await loudness(browser, url, { selector: ".d", trigger: "hover", durationMs: 300 }, read), null, "unknown is not zero");
});

run("late headlines, many hands and the default curve are reported", async () => {
  const f = await page("many", "h1{animation:u 3s both}@keyframes u{from{transform:translateY(40px)}}" + [1, 2, 3, 4, 5, 6, 7].map(i => `.t${i}{transition:color ${i * 100}ms cubic-bezier(0.${i},0,0,1)}`).join(""), `<h1>Late</h1>${[1, 2, 3, 4, 5, 6, 7].map(i => `<p class=t${i}>line</p>`).join("")}`);
  const p = await browser.newPage(); await p.goto(f); const words = await vocabulary(p);
  assert.equal(words.curves.length, 8); assert.equal(words.times.length, 8); assert.ok(words.curves.some(([c]) => c === "ease"));
  assert.equal((await opening(browser, f)).headline, 3000);
});

run("decoration chasing the mouse and grain are tells, a label is not", async () => {
  const chase = inner => `<h1>Oak doors, hung in a day</h1><div id=d>${inner}</div><script>onmousemove=e=>d.style.transform=\`translate(\${e.clientX-10}px,\${e.clientY-10}px)\`</script>`;
  const css = "#d{position:fixed;left:0;top:0;width:20px;height:20px;pointer-events:none;border:1px solid}", grain = `body::after{content:"";position:fixed;inset:0;pointer-events:none;background:url("data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg'><filter id='n'><feTurbulence/></filter></svg>")}`;
  await Promise.all([page("dot", css + grain, chase("")), page("label", css, chase("drag"))]);
  const ids = async name => JSON.parse((await node(resolve(".agents/skills/axiom/scripts/tell-score.mjs"), `${name}.html`, "--json")).out).hits.map(h => h.id);
  const [dot, label] = await Promise.all([ids("dot"), ids("label")]);
  assert.ok(dot.includes("cursor-follower") && dot.includes("grain-overlay"), String(dot)); assert.ok(!label.includes("cursor-follower"));
});
