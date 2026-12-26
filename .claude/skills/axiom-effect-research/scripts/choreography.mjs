// What a visitor sees while the page moves: is the signature big enough, does
// every stretch of scrolling show something, do the parts share one language of
// movement, does the page breathe. Used by motion-audit.mjs.
import { MOBILE, open } from "./browser.mjs";

const COLS = 48, SHAPES = 96;

/** Screenshots as small grids of RGB numbers, decoded by the browser itself. */
export async function decoder(browser) {
  const page = await browser.newPage();
  return (buffer, cols = COLS) => page.evaluate(async ([data, cols]) => {
    const image = new Image(); image.src = `data:image/png;base64,${data}`; await image.decode();
    const rows = Math.round(cols * image.height / image.width), c = Object.assign(document.createElement("canvas"), { width: cols, height: rows }).getContext("2d", { willReadFrequently: true });
    c.imageSmoothingQuality = "high"; c.drawImage(image, 0, 0, cols, rows);
    return { cols, rows, data: [...c.getImageData(0, 0, cols, rows).data].filter((_, i) => i % 4 < 3) };
  }, [buffer.toString("base64"), cols]);
}
const shot = page => page.screenshot({ scale: "css", animations: "allow", caret: "initial" });

/** Share of the screen that is visibly different, 0 to 1. */
export function changed(a, b, threshold = 18) {
  let n = 0;
  for (let i = 0; i < a.data.length; i += 3) if (Math.max(Math.abs(a.data[i] - b.data[i]), Math.abs(a.data[i + 1] - b.data[i + 1]), Math.abs(a.data[i + 2] - b.data[i + 2])) > threshold) n++;
  return n / (a.data.length / 3);
}
/** Share of the screen with something drawn in it: neighbours that differ. */
export function density({ data, cols, rows }) {
  const lum = Array.from({ length: cols * rows }, (_, i) => (data[i * 3] * 2 + data[i * 3 + 1] * 5 + data[i * 3 + 2]) / 8);
  let n = 0;
  for (let y = 0; y < rows - 1; y++) for (let x = 0; x < cols - 1; x++) { const i = y * cols + x; if (Math.abs(lum[i] - lum[i + 1]) + Math.abs(lum[i] - lum[i + cols]) > 12) n++; }
  return n / ((cols - 1) * (rows - 1));
}

/** Every curve and duration the stylesheets hold, used or not, menus included. */
export function vocabulary(page) {
  return page.evaluate(() => {
    const curves = new Map(), times = new Map(), list = v => v.split(/,(?![^(]*\))/).map(s => s.trim());
    const note = (map, key, el) => { if (!map.has(key)) map.set(key, `<${el.tagName.toLowerCase()}${el.classList.length ? `.${el.classList[0]}` : el.id ? `#${el.id}` : ""}>`); };
    for (const el of document.body.querySelectorAll("*")) for (const pseudo of [null, "::before", "::after"]) {
      const s = getComputedStyle(el, pseudo); if (pseudo && ["none", "normal"].includes(s.content)) continue;
      const pairs = [];
      if (s.transitionDuration !== "0s") { const d = list(s.transitionDuration), e = list(s.transitionTimingFunction); list(s.transitionProperty).forEach((_, i) => pairs.push([d[i % d.length], e[i % e.length]])); }
      if (s.animationName !== "none" && ["auto", undefined, ""].includes(s.animationTimeline)) { const d = list(s.animationDuration), e = list(s.animationTimingFunction); list(s.animationName).forEach((_, i) => pairs.push([d[i % d.length], e[i % e.length]])); }
      for (const [d, e] of pairs) { const ms = Math.round(parseFloat(d) * (d.endsWith("ms") ? 1 : 1000)); if (ms > 1) { note(times, ms, el); if (e !== "linear") note(curves, e, el); } }
    }
    return { curves: [...curves], times: [...times].sort((a, b) => a[0] - b[0]) };
  });
}

/** Timed animations that start by themselves when the page opens. */
export async function opening(browser, url) {
  const page = await browser.newPage(MOBILE);
  await page.addInitScript(() => {
    const seen = new WeakSet(); window.__opening = [];
    const look = () => { for (const a of document.getAnimations?.() ?? []) { if (seen.has(a) || a.timeline !== document.timeline) continue; seen.add(a); const t = a.effect?.getComputedTiming?.(), el = a.effect?.target; if (t && t.iterations !== Infinity && el) window.__opening.push({ end: t.endTime, h1: !!(el.closest("h1") || el.querySelector?.("h1")), hides: a.effect.getKeyframes().some(k => ["opacity", "transform", "translate", "clipPath"].some(p => p in k)) }); } if (performance.now() < 1500) requestAnimationFrame(look); };
    requestAnimationFrame(look);
  });
  await open(page, url); await page.waitForTimeout(700);
  const all = await page.evaluate(() => window.__opening); await page.close();
  return { headline: Math.max(0, ...all.filter(a => a.h1 && a.hides).map(a => a.end)), all: Math.max(0, ...all.map(a => a.end)) };
}

/** Half a screen at a time down the page: stretches where nothing happens, and how full each screen is. */
export async function descend(browser, url, read) {
  const page = await browser.newPage({ ...MOBILE, deviceScaleFactor: 1 });
  await open(page, url);
  const { height, view } = await page.evaluate(() => ({ height: document.documentElement.scrollHeight, view: innerHeight }));
  const stops = Math.min(40, Math.floor((height - view) / (view / 2)) + 1), full = [];
  let last = null, still = 0, worst = 0, where = 0;
  for (let i = 0; i < stops; i++) {
    await page.evaluate(y => scrollTo({ top: y, behavior: "instant" }), i * view / 2); await page.waitForTimeout(i < 2 ? 500 : 180);
    const image = await shot(page), now = await read(image);
    if (last) { still = changed(last, now) < 0.01 ? still + 0.5 : 0; if (still > worst) { worst = still; where = i / 2 - still; } }
    if (i % 2 === 0) full.push(+density(await read(image, SHAPES)).toFixed(3));
    last = now;
  }
  await page.close();
  return { screens: +(height / view).toFixed(1), dead: worst, deadFrom: where, density: full };
}

/** How much of a phone screen the signature moves while it is being used. Null: cannot tell. */
export async function loudness(browser, url, effect, read) {
  const page = await browser.newPage({ ...MOBILE, deviceScaleFactor: 1 });
  await open(page, url);
  const spot = page.locator(effect.triggerSelector ?? effect.selector).first();
  try {
    if (effect.trigger === "scroll" || effect.trigger === "intersection") {
      const { height, view } = await page.evaluate(() => ({ height: document.documentElement.scrollHeight, view: innerHeight }));
      let most = 0;
      for (let y = 0; y <= Math.min(height - view, view * 20); y += view / 4) {
        most = Math.max(most, await page.evaluate(async ([y, selector]) => {
          scrollTo({ top: y, behavior: "instant" }); await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
          const cells = new Uint8Array(400); // 20 x 20 grid, so overlapping parts are not counted twice
          for (const root of document.querySelectorAll(selector)) for (const a of root.getAnimations({ subtree: true })) {
            const p = a.effect.getComputedTiming().progress; if (p === null || p <= 0.001 || p >= 0.999) continue;
            const b = a.effect.target.getBoundingClientRect();
            for (let i = 0; i < 400; i++) { const x = (i % 20 + 0.5) * innerWidth / 20, v = (Math.floor(i / 20) + 0.5) * innerHeight / 20; if (x > b.left && x < b.right && v > b.top && v < b.bottom) cells[i] = 1; }
          }
          return cells.reduce((a, b) => a + b, 0) / 400;
        }, [y, effect.selector]));
      }
      return most || null;
    }
    if (effect.trigger !== "click" && effect.trigger !== "drag") return null;
    await spot.scrollIntoViewIfNeeded({ timeout: 2000 }); await page.waitForTimeout(400);
    const before = await read(await shot(page));
    if (effect.trigger === "click") {
      let most = 0; const time = typeof effect.durationMs === "number" ? effect.durationMs : 400;
      await spot.tap({ timeout: 2000 });
      for (const wait of [time * 0.3, time * 0.3, time * 0.8]) { await page.waitForTimeout(wait); most = Math.max(most, changed(before, await read(await shot(page)))); }
      return most;
    }
    const b = await spot.boundingBox(), cdp = await page.context().newCDPSession(page), x = Math.min(330, Math.max(60, b.x + b.width / 2)), y = Math.min(780, Math.max(60, b.y + b.height / 2));
    const touch = (type, x, y) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x, y }] });
    let most = 0;
    for (const [dx, dy] of [[x > 195 ? -150 : 150, 0], [0, y > 420 ? -150 : 150]]) {
      await touch("touchStart", x, y);
      for (let i = 1; i <= 8; i++) { await touch("touchMove", x + dx * i / 8, y + dy * i / 8); await page.waitForTimeout(16); }
      await page.waitForTimeout(60);
      if (!await page.evaluate(() => scrollY)) most = Math.max(most, changed(before, await read(await shot(page))));
      await touch("touchEnd"); await page.waitForTimeout(500);
    }
    return most || null;
  } catch { return null; } finally { await page.close(); }
}
