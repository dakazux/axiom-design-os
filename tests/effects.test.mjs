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
