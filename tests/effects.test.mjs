// Every recipe is played with real touch events on an emulated phone.
import { test, after } from "node:test";
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
import { MOBILE, requirePlaywright, toUrl } from "../.agents/skills/axiom-effect-research/scripts/browser.mjs";

const DIR = ".agents/skills/axiom-effect-research/effects";
const browser = await requirePlaywright().launch();
after(() => browser.close());
const SHOTS = process.env.SHOTS;
if (SHOTS) mkdirSync(SHOTS, { recursive: true });

async function phone(name, options = {}) {
  const page = await browser.newPage({ ...MOBILE, ...options });
  const errors = [];
  page.on("pageerror", e => errors.push(e.message));
  await page.goto(await toUrl(`${DIR}/${name}.html`));
  const cdp = await page.context().newCDPSession(page);
  const touch = (type, x, y) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x, y }] });
  return {
    page, errors, touch,
    shot: tag => SHOTS && page.screenshot({ path: `${SHOTS}/${name}-${tag}.png` }),
    async drag([x0, y0], [x1, y1], { steps = 8, wait = 16, hold = false } = {}) {
      await touch("touchStart", x0, y0);
      for (let i = 1; i <= steps; i++) { await touch("touchMove", x0 + (x1 - x0) * i / steps, y0 + (y1 - y0) * i / steps); await page.waitForTimeout(wait); }
      if (!hold) await touch("touchEnd");
    }
  };
}
const scroll = (page, y) => page.evaluate(async top => { scrollTo({ top, behavior: "instant" }); await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))); }, y);
const run = (name, fn) => test(name, { concurrency: true }, fn);

run("press: shrinks under the finger, toggles once", async () => {
  const { page, shot } = await phone("press");
  const b = await page.locator(".save").boundingBox();
  await page.mouse.move(b.x + 20, b.y + 20); await page.mouse.down(); // raw CDP touches never set :active
  await page.waitForTimeout(200);
  assert.match(await page.locator(".save").evaluate(el => getComputedStyle(el).transform), /matrix\(0\.9/);
  await shot("down");
  await page.mouse.up();
  assert.equal(await page.locator(".save").getAttribute("aria-pressed"), "true");
  await page.locator(".save").tap();
  assert.equal(await page.locator(".save").getAttribute("aria-pressed"), "false");
});

run("sheet: small slow drag returns, flick closes, focus comes back", async () => {
  const { page, drag, touch, shot } = await phone("sheet");
  const open = () => page.evaluate(() => document.querySelector("#sheet").open);
  await page.locator("#open").tap();
  await page.waitForTimeout(450);
  const g = await page.locator(".grip").boundingBox(), x = g.x + g.width / 2, y = g.y + 20;
  await drag([x, y], [x, y + 60], { steps: 10, wait: 30, hold: true });
  await shot("dragging");
  await page.waitForTimeout(120);
  await touch("touchEnd");
  await page.waitForTimeout(450);
  assert.equal(await open(), true);
  await drag([x, y], [x, y + 90], { steps: 4, wait: 8 });
  await page.waitForTimeout(500);
  assert.equal(await open(), false);
  assert.equal(await page.evaluate(() => document.activeElement.id), "open");
});

run("deck: nudge returns, throw advances, buttons do the same", async () => {
  const { page, drag, touch, shot } = await phone("deck");
  const top = () => page.locator(".deck li").first().textContent();
  const b = await page.locator(".deck li").first().boundingBox(), x = b.x + b.width / 2, y = b.y + 80;
  await drag([x, y], [x + 40, y], { steps: 10, wait: 30 });
  await page.waitForTimeout(200);
  assert.equal(await top(), "North wall");
  await drag([x, y], [x + 110, y], { steps: 5, wait: 10, hold: true });
  await shot("held");
  await touch("touchEnd");
  await page.waitForTimeout(700);
  assert.equal(await top(), "Kitchen, 7am");
  await page.locator("#back").tap();
  assert.equal(await top(), "North wall");
});

run("rail: snaps, and the picture drifts inside its frame", async () => {
  const { page, shot } = await phone("rail");
  const x = () => page.locator(".frame div").nth(1).evaluate(el => new DOMMatrix(getComputedStyle(el).transform).e);
  const before = await x();
  await page.locator(".rail").evaluate(async el => { el.scrollTo({ left: 300, behavior: "instant" }); await new Promise(r => setTimeout(r, 200)); });
  assert.notEqual(await x(), before);
  await shot("second");
  const left = await page.locator("figure").nth(1).evaluate(el => el.getBoundingClientRect().left);
  assert.ok(Math.abs(left - 20) < 2, `snapped at ${left}`);
});

run("collapse: title ends inside a 60px bar", async () => {
  const { page, shot } = await phone("collapse");
  const tall = await page.locator("h1").evaluate(el => el.getBoundingClientRect().height);
  await scroll(page, 260); await shot("half");
  await scroll(page, 900); await shot("bar");
  const h = await page.locator("h1").boundingBox();
  assert.ok(h.height < tall / 2);
  assert.ok(h.y >= 0 && h.y + h.height <= 60, JSON.stringify(h));
});

run("chapters: each plate is wiped in, plain stack when motion is reduced", async () => {
  const { page, shot } = await phone("chapters");
  const start = await page.locator(".story").evaluate(el => el.offsetTop), view = 844;
  const clip = n => page.locator("figure").nth(n).evaluate(el => getComputedStyle(el).clipPath);
  assert.match(await clip(1), /100%/);
  await scroll(page, start + view * 0.72); await shot("wiping");
  assert.match(await clip(1), /inset\((?!0px|100%)/);
  await scroll(page, start + view * 2.35);
  assert.match(await clip(2), /^inset\(0(%|px)[ 0px]*\)$/);
  const calm = await phone("chapters", { reducedMotion: "reduce" });
  assert.equal(await calm.page.locator(".stage").evaluate(el => getComputedStyle(el).position), "static");
});

run("morph: opens, focuses the title, system back undoes it", async () => {
  const { page, errors, shot } = await phone("morph");
  await page.locator("a[href='#madder']").tap();
  await page.waitForTimeout(150); await shot("midway");
  await page.waitForTimeout(500);
  assert.equal(await page.evaluate(() => document.activeElement.textContent), "Madder");
  await page.goBack();
  await page.waitForTimeout(600);
  assert.equal(await page.locator("#list").isVisible(), true);
  assert.equal(await page.evaluate(() => document.activeElement.getAttribute("href")), "#madder");
  assert.deepEqual(errors, []);
});

run("scrub: follows the finger, coasts, stops, answers to keys", async () => {
  const { page, drag, shot } = await phone("scrub");
  const at = () => page.locator("canvas").getAttribute("aria-valuenow");
  const b = await page.locator("canvas").boundingBox(), y = b.y + b.height / 2;
  await drag([b.x + 60, y], [b.x + 220, y], { steps: 6, wait: 12 });
  const lifted = await at();
  assert.notEqual(lifted, "0");
  await page.waitForTimeout(1500);
  const rest = await at(); await shot("turned");
  await page.waitForTimeout(200);
  assert.equal(await at(), rest);
  await page.locator("canvas").press("ArrowRight");
  assert.notEqual(await at(), rest);
});

run("scrub: scrolling past it changes nothing", async () => {
  const { page, drag } = await phone("scrub");
  await page.addStyleTag({ content: "body{min-height:300svh}" });
  const b = await page.locator("canvas").boundingBox();
  await page.evaluate(top => scrollTo(0, top), Math.max(0, b.y - 200));
  const c = await page.locator("canvas").boundingBox(), x = c.x + 150;
  await drag([x, c.y + 250], [x + 14, c.y + 40], { steps: 10 });
  await page.waitForTimeout(400);
  assert.equal(await page.locator("canvas").getAttribute("aria-valuenow"), "0");
});

run("relief: draws, answers the finger, then sleeps", async () => {
  const { page, drag, errors, shot } = await phone("relief");
  await page.addScriptTag({ content: "window.draws=0;const d=WebGLRenderingContext.prototype.drawArrays;WebGLRenderingContext.prototype.drawArrays=function(...a){window.draws++;return d.apply(this,a)}" });
  assert.equal(await page.locator(".plate").evaluate(el => el.classList.contains("lit")), true);
  await drag([60, 500], [330, 480], { steps: 8, wait: 20 });
  assert.ok(await page.evaluate(() => window.draws) > 0);
  await page.waitForTimeout(2500); await shot("lit");
  const settled = await page.evaluate(() => window.draws);
  await page.waitForTimeout(300);
  assert.equal(await page.evaluate(() => window.draws), settled, "loop must sleep");
  assert.deepEqual(errors, []);
});

run("camera: travels, rests at each stop, plain drawing when motion is reduced", async () => {
  const { page, shot, errors } = await phone("camera");
  const zoom = () => page.locator(".stage svg").evaluate(el => new DOMMatrix(getComputedStyle(el).transform).a);
  const start = await page.locator(".story").evaluate(el => el.offsetTop), go = part => scroll(page, start + 844 * 4.2 * part);
  await go(0); assert.equal(await zoom(), 1);
  await go(0.27); const a = await zoom(); await go(0.36); assert.equal(await zoom(), a, "a rest is a rest"); assert.ok(a > 3); await shot("first");
  const shown = n => page.locator("li").nth(n).evaluate(el => getComputedStyle(el).clipPath);
  assert.match(await shown(0), /^inset\(0(%|px)[ 0px]*\)$/); assert.match(await shown(1), /100%/);
  await go(0.95); await shot("last"); assert.match(await shown(2), /^inset\(0(%|px)[ 0px]*\)$/);
  const calm = await phone("camera", { reducedMotion: "reduce" });
  assert.equal(await calm.page.locator(".stage").evaluate(el => getComputedStyle(el).position), "static");
  assert.deepEqual(errors, []);
});

run("headline: set within 900ms, marks above İ survive, lines part with scroll", async () => {
  const { page, shot } = await phone("headline");
  const ends = await page.locator(".mask > span").evaluateAll(els => els.map(el => el.getAnimations()[0]?.effect.getComputedTiming().endTime ?? 0));
  assert.ok(Math.max(...ends) <= 900, String(ends));
  await page.waitForTimeout(900);
  assert.equal((await page.locator("h1").textContent()).replace(/\s+/g, " ").trim(), "İki kez ölç, bir kez");
  const room = await page.locator(".mask").first().evaluate(el => { const r = document.createRange(); r.selectNodeContents(el); return parseFloat(getComputedStyle(el).paddingTop) / parseFloat(getComputedStyle(el).fontSize); });
  assert.ok(room >= 0.2, "mask must be taller than the line");
  const x = n => page.locator(".line").nth(n).evaluate(el => new DOMMatrix(getComputedStyle(el).transform).e);
  assert.equal(await x(0), 0); await scroll(page, 300); await shot("parting");
  assert.ok(await x(0) < -30 && await x(1) > 30);
});

run("crossing: the tapped picture is carried to a real second page", async () => {
  const { page } = await phone("crossing");
  await page.addInitScript(() => addEventListener("pagereveal", e => { window.carried = !!e.viewTransition; e.viewTransition?.ready.then(() => { window.moved = document.getAnimations().filter(a => /group\(pot-b\)/.test(a.effect.pseudoElement)).length; }).catch(() => {}); }));
  await page.locator("#b").tap(); await page.waitForURL(/crossing-2/); await page.waitForTimeout(700);
  assert.equal(await page.evaluate(() => window.carried), true); assert.ok(await page.evaluate(() => window.moved) >= 1);
  assert.equal(await page.locator("h1:visible").textContent(), "Iron red");
  await page.goBack(); await page.waitForTimeout(300); assert.equal(await page.locator("h1").textContent(), "Three glazes");
});

run("grains: answer the finger, go home, sleep; plain text when motion is reduced", async () => {
  const { page, drag, errors, shot } = await phone("grains");
  await page.evaluate(() => { window.clears = 0; const c = CanvasRenderingContext2D.prototype.clearRect; CanvasRenderingContext2D.prototype.clearRect = function (...a) { window.clears++; return c.apply(this, a); }; });
  const ink = () => page.evaluate(() => { const c = document.querySelector("canvas"), d = c.getContext("2d").getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 3; i < d.length; i += 4000) n = (n * 31 + d[i]) % 1e9; return n; });
  const before = await ink();
  await drag([70, 370], [320, 385], { steps: 10, hold: true }); await shot("ploughed");
  assert.notEqual(await ink(), before); assert.ok(await page.evaluate(() => window.clears) > 0);
  await page.evaluate(() => document.querySelector("canvas").dispatchEvent(new PointerEvent("pointerup")));
  await page.waitForFunction(() => { const n = window.clears; return new Promise(r => setTimeout(() => r(window.clears === n), 300)); }, null, { timeout: 8000 });
  assert.equal(await page.locator("h1").textContent(), "Salt");
  const calm = await phone("grains", { reducedMotion: "reduce" });
  assert.equal(await calm.page.locator("canvas").count(), 0);
  assert.deepEqual(errors, []);
});

run("sound: silent until asked, remembered, always visible too", async () => {
  const { page, errors } = await phone("sound");
  await page.evaluate(() => { window.notes = 0; const s = OscillatorNode.prototype.start; OscillatorNode.prototype.start = function (...a) { window.notes++; return s.apply(this, a); }; });
  const notes = () => page.evaluate(() => window.notes);
  await page.locator("[data-play=refuse]").tap();
  assert.equal(await notes(), 0); assert.equal(await page.locator("#said").textContent(), "That date is taken.");
  await page.locator("#sound").tap(); await page.locator("[data-play=tick]").tap(); assert.ok(await notes() >= 2);
  await page.reload(); assert.equal(await page.locator("#sound").getAttribute("aria-pressed"), "true");
  assert.deepEqual(errors, []);
});
