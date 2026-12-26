#!/usr/bin/env node
// AXIOM Motion Audit: "unobserved = unbuilt". Plays the page on a phone and a
// desktop, then compares what moved with what the spec promised.
//
//   node motion-audit.mjs <file.html|url> [--spec motion-spec.json] [--out report.json] [--cpu 4]
//
// Exit: 0 clean | 1 failures | 2 usage
import { readFileSync, writeFileSync } from "node:fs";
import { requirePlaywright, toUrl, parseArgs, open, MOBILE, DESKTOP } from "./browser.mjs";
import { decoder, descend, loudness, opening, vocabulary } from "./choreography.mjs";

const args = parseArgs(process.argv.slice(2));
const target = args._[0] ?? args.url;
if (!target) {
  console.error("Usage: node motion-audit.mjs <file.html|url> [--spec motion-spec.json] [--out report.json] [--cpu 4]");
  process.exit(2);
}
const url = await toUrl(target);
const spec = args.spec ? JSON.parse(readFileSync(args.spec, "utf8")) : null;
const throttle = Number(args.cpu ?? 4);
const issues = [];
const add = (level, id, detail) => { if (!issues.some(i => i.id === id && i.detail === detail)) issues.push({ level, id, detail }); };

const LAYOUT = ["width", "height", "top", "left", "right", "bottom", "margin", "padding", "inset", "font-size", "line-height", "border-width", "gap", "grid-template"];

// Records every animation that runs from now on, and frame gaps while scrolling.
function record() {
  const seen = new Map();
  const path = el => el ? el.tagName.toLowerCase() + (el.id ? `#${el.id}` : el.classList?.length ? `.${el.classList[0]}` : "") : "?";
  window.__axiom = { frames: [], seen, scrolling: false, webgl: false };
  const getContext = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function (type, ...rest) { if (/webg/.test(type)) window.__axiom.webgl = true; return getContext.call(this, type, ...rest); };
  let last = performance.now();
  const tick = now => {
    if (window.__axiom.scrolling) window.__axiom.frames.push(now - last);
    last = now;
    for (const a of document.getAnimations?.() ?? []) {
      const el = a.effect?.target, timing = a.effect?.getTiming?.() ?? {};
      const props = [...new Set((a.effect?.getKeyframes?.() ?? []).flatMap(k => Object.keys(k)))].filter(k => !["offset", "easing", "composite", "computedOffset"].includes(k));
      const key = `${a.animationName ?? a.transitionProperty ?? "waapi"}|${path(el)}|${a.effect?.pseudoElement ?? ""}`;
      if (!seen.has(key)) seen.set(key, {
        name: a.animationName ?? a.transitionProperty ?? (a.id || "waapi"), on: path(el), props,
        durationMs: typeof timing.duration === "number" ? timing.duration : null,
        infinite: timing.iterations === Infinity,
        scrollDriven: !!a.timeline && a.timeline !== document.timeline
      });
    }
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

/** Scrolls like a person and returns how far the page really went. */
async function scrollThrough(page, touch) {
  const { height, view, width } = await page.evaluate(() => ({ height: document.documentElement.scrollHeight, view: innerHeight, width: innerWidth }));
  const distance = Math.min(height - view, 6000);
  const position = () => page.evaluate(() => scrollY);
  const start = await position(), began = Date.now();
  await page.evaluate(() => { window.__axiom.scrolling = true; });
  if (distance <= 0) await page.waitForTimeout(800);
  else if (touch) {
    // Synthesised touch scroll gestures move nothing in some Chromium builds, so
    // send the finger itself. The left edge avoids carousels and drag handles.
    const cdp = await page.context().newCDPSession(page);
    const finger = (type, y) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x: 12, y }] });
    const from = view * 0.85, reach = view * 0.7, steps = 16;
    for (let swipe = 0; swipe < Math.min(8, Math.ceil(distance / reach)); swipe++) {
      await finger("touchStart", from);
      for (let i = 1; i <= steps; i++) { await finger("touchMove", from - reach * i / steps); await page.waitForTimeout(12); }
      await finger("touchEnd");
      await page.waitForTimeout(120);
    }
  } else {
    await page.mouse.move(width / 2, view / 2);
    for (let done = 0; done < distance; done += 120) { await page.mouse.wheel(0, 120); await page.waitForTimeout(24); }
  }
  if (Date.now() - began < 700) await page.waitForTimeout(700 - (Date.now() - began));
  const moved = Math.abs(await position() - start);
  await page.evaluate(() => { window.__axiom.scrolling = false; });
  return { moved, scrollable: distance > 40 };
}

const fpsOf = frames => {
  if (frames.length < 10) return null;
  const sorted = [...frames].sort((a, b) => a - b);
  return { average: Math.round(1000 / (frames.reduce((a, b) => a + b, 0) / frames.length)), p95ms: Math.round(sorted[Math.floor(sorted.length * 0.95)]) };
};

// Text a reader can never see, once the whole page has been scrolled.
function invisible() {
  return [...document.body.querySelectorAll("h1, h2, h3, p, li, a, button, img")].filter(el => {
    const b = el.getBoundingClientRect();
    if (b.width < 2 || b.height < 2 || el.closest("dialog, [popover], [hidden], [inert], [aria-hidden=true], details:not([open]), template")) return false;
    for (let p = el; p && p !== document.documentElement; p = p.parentElement) {
      const s = getComputedStyle(p);
      if (s.visibility === "hidden" || (p.getAnimations?.() ?? []).some(a => a.timeline !== document.timeline)) return false; // scroll-driven: shown on arrival
      if (parseFloat(s.opacity) < 0.05) return true;
    }
    return false;
  }).map(el => `<${el.tagName.toLowerCase()}> "${(el.textContent || el.alt || "").trim().replace(/\s+/g, " ").slice(0, 32)}"`);
}

async function step(page) {
  await page.evaluate(async () => {
    for (let y = 0; y <= document.documentElement.scrollHeight; y += innerHeight * 0.6) { scrollTo({ top: y, behavior: "instant" }); await new Promise(d => setTimeout(d, 90)); }
  });
  await page.waitForTimeout(900);
}

const browser = await requirePlaywright().launch();
const report = { url, profiles: {}, spec: [], issues };
try {
  // What can this machine do at all? A blank page is the yardstick.
  const blank = await browser.newPage(MOBILE);
  await blank.setContent("<body style='height:7000px'>");
  await blank.evaluate(record);
  await scrollThrough(blank, true);
  report.baseline = fpsOf(await blank.evaluate(() => window.__axiom.frames));
  // Without a GPU, WebGL runs on the CPU and says nothing about a real phone.
  report.softwareGl = await blank.evaluate(() => {
    const gl = document.createElement("canvas").getContext("webgl"), info = gl?.getExtension("WEBGL_debug_renderer_info");
    return !gl || /swiftshader|llvmpipe|software/i.test(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER));
  });
  await blank.close();

  for (const [name, options] of Object.entries({ mobile: MOBILE, desktop: DESKTOP })) {
    const page = await browser.newPage(options);
    page.on("pageerror", error => add("fail", "script-error", `${name}: ${error.message.split("\n")[0]}`));
    await page.addInitScript(record);
    if (name === "mobile" && throttle > 1) await (await page.context().newCDPSession(page)).send("Emulation.setCPUThrottlingRate", { rate: throttle });
    await open(page, url);
    await page.waitForTimeout(500);
    const travel = await scrollThrough(page, name === "mobile");
    const { frames, seen, webgl } = await page.evaluate(() => ({ webgl: window.__axiom.webgl, frames: window.__axiom.frames, seen: [...window.__axiom.seen.values()] }));
    const fps = fpsOf(frames);
    report.profiles[name] = { fps, travel: travel.moved, animations: seen };
    if (travel.scrollable && travel.moved < 40) add("fail", "scroll-blocked", `${name}: swiping did not move the page, so nothing was measured; something may be trapping scroll`);
    else if (fps && fps.average < 50) {
      if (webgl && report.softwareGl) add("warn", "fps-unmeasurable", `${name}: ${fps.average} fps, but WebGL has no GPU here; measure on a real device`);
      else if (report.softwareGl && fps.average >= 35) add("warn", "fps-no-gpu", `${name}: ${fps.average} fps drawn by the CPU alone; below the 50 floor here, confirm on a phone`);
      else if (report.baseline?.average >= 55) add("fail", "fps", `${name}: ${fps.average} fps while scrolling (p95 ${fps.p95ms}ms), floor is 50`);
      else add("warn", "fps-unmeasurable", `this machine only reaches ${report.baseline?.average} fps on a blank page; measure on a real device`);
    }
    for (const a of seen) {
      const layout = a.props.filter(p => LAYOUT.some(l => p.replace(/[A-Z]/g, c => `-${c.toLowerCase()}`).startsWith(l)));
      if (layout.length) add("fail", "layout-animation", `${a.on} animates ${layout.join(", ")}; use transform, opacity or clip-path`);
      if (a.infinite && !a.scrollDriven) add("warn", "infinite-loop", `${a.on} (${a.name}) never stops; WCAG 2.2.2 needs a pause control past 5s`);
    }
    await page.close();
  }

  // Reduced motion: nothing may travel, everything must stay readable.
  const calm = await browser.newPage({ ...MOBILE, reducedMotion: "reduce" });
  await calm.addInitScript(record);
  await open(calm, url);
  await step(calm);
  const moving = (await calm.evaluate(() => [...window.__axiom.seen.values()])).filter(a => (a.scrollDriven || a.durationMs > 100) && a.props.some(p => /transform|translate|scale|rotate|offset|clipPath/i.test(p)));
  for (const a of moving) add("fail", "reduced-motion", `${a.on} (${a.name}) still moves under prefers-reduced-motion`);
  const lost = await calm.evaluate(invisible);
  if (lost.length) add("fail", "reduced-motion-hides-content", `${lost.length}x: ${lost.slice(0, 3).join(", ")}`);
  await calm.close();

  // No script: a failed bundle must not leave a blank page.
  const plain = await browser.newContext({ ...MOBILE, javaScriptEnabled: false });
  const still = await plain.newPage();
  await open(still, url);
  const blankText = await still.evaluate(invisible).catch(() => []);
  if (blankText.length) add("fail", "hidden-without-js", `${blankText.length}x: ${blankText.slice(0, 3).join(", ")}`);
  await plain.close();

  // The page as a performance. Numbers for a conversation: only waiting blocks.
  const read = await decoder(browser), signature = spec?.effects?.find(e => e.signature && e.selector && e.trigger);
  const [way, start, words, loud] = await Promise.all([
    descend(browser, url, read), opening(browser, url),
    (async () => { const page = await browser.newPage(MOBILE); await open(page, url); return vocabulary(page); })(),
    signature ? loudness(browser, url, signature, read) : null
  ]);
  report.choreography = { ...way, opening: start, curves: words.curves.map(c => c[0]), times: words.times.map(t => t[0]), signature: loud };
  if (way.dead >= 1.5) add(way.dead >= 3 ? "fail" : "warn", "dead-scroll", `${way.dead} screens of scrolling change nothing, from screen ${way.deadFrom + 1}; a pinned part must show something new at least every screen`);
  if (start.headline > 1000) add(start.headline > 2500 ? "fail" : "warn", "slow-headline", `the headline is still arriving after ${Math.round(start.headline)}ms; have it in place within 900`);
  if (words.curves.length > 4) add("warn", "many-curves", `${words.curves.length} different curves (${words.curves.slice(0, 5).map(([c, el]) => `${c.slice(0, 32)} on ${el}`).join("; ")}); arrive, move, leave and one spring are enough (motion.mjs)`);
  if (words.times.length > 6) add("warn", "many-durations", `${words.times.length} different durations: ${words.times.map(t => t[0]).join(", ")}ms; name six at most (motion.mjs)`);
  if (words.curves.some(([c]) => c === "ease")) add("warn", "default-curve", `${words.curves.find(([c]) => c === "ease")[1]} moves with "ease", which is what you get when nobody chose`);
  if (loud !== null && loud < 0.12) add("warn", "signature-quiet", `${signature.name} changes ${Math.round(loud * 100)}% of a phone screen; people will not remember it (references/effects.md, "Is the signature big enough")`);
  if (way.density.length >= 4 && Math.max(...way.density) < Math.min(...way.density) * 1.35) add("warn", "flat-rhythm", `all ${way.density.length} screens are equally full (${way.density.map(d => Math.round(d * 100)).join(", ")}); let one be nearly empty, or one be packed`);

  // Spec versus browser
  if (spec) {
    const effects = spec.effects ?? [];
    const signatures = effects.filter(e => e.signature).length;
    if (signatures !== 1) add("fail", "signature-count", `spec marks ${signatures} signature motions, must be exactly 1`);
    for (const effect of effects) {
      const missing = ["name", "selector", "trigger", "durationMs", "easing", "interrupt", "exit", "reducedMotion", "stagger", "touch"].filter(f => effect[f] === undefined);
      if (missing.length) { add("fail", "spec-incomplete", `${effect.name ?? "unnamed"}: ${missing.join(", ")}`); continue; }
      const page = await browser.newPage(effect.trigger === "hover" ? DESKTOP : MOBILE);
      await open(page, url);
      const spot = page.locator(effect.triggerSelector ?? effect.selector).first();
      if (!await spot.count()) { add("fail", "spec-missing-element", `${effect.name}: ${effect.triggerSelector ?? effect.selector}`); await page.close(); continue; }
      const sampling = page.evaluate(async ([selector, acted]) => {
        const before = new Set(acted ? document.getAnimations() : []); // still running from the opening, not an answer to the tap
        for (let i = 0; i < 90; i++) {
          for (const el of document.querySelectorAll(selector)) for (const a of el.getAnimations({ subtree: true }).sort((a, b) => (b.effect.target === el) - (a.effect.target === el))) { // the named element first, then its parts
            if (before.has(a)) continue;
            const t = a.effect.getTiming(), frames = a.effect.getKeyframes();
            return { durationMs: typeof t.duration === "number" ? t.duration : null, easing: t.easing !== "linear" ? t.easing : frames[0]?.easing ?? "linear", scrollDriven: a.timeline !== document.timeline };
          }
          await new Promise(requestAnimationFrame);
        }
        return null;
      }, [effect.selector, ["click", "hover"].includes(effect.trigger)]);
      await page.waitForTimeout(50);
      if (effect.trigger === "load") await page.reload().catch(() => {});
      else if (effect.trigger === "click") await spot.tap({ timeout: 2000 }).catch(e => add("fail", "spec-trigger", `${effect.name}: ${e.message.split("\n")[0]}`));
      else if (effect.trigger === "hover") await spot.hover({ timeout: 2000 }).catch(() => {});
      else if (effect.trigger === "scroll" || effect.trigger === "intersection") await spot.scrollIntoViewIfNeeded().catch(() => {});
      let actual = effect.trigger === "drag" || effect.trigger === "load" ? await sampling.catch(() => null) : await sampling;
      if (effect.trigger === "load") actual = report.profiles.mobile.animations.find(a => a.on === effect.selector) ?? actual;
      report.spec.push({ name: effect.name, expected: { durationMs: effect.durationMs, easing: effect.easing }, actual });
      if (effect.trigger === "drag" || effect.durationMs === "scrubbed") {
        if (effect.trigger !== "drag" && actual && !actual.scrollDriven) add("fail", "spec-drift", `${effect.name}: spec says scrubbed, browser runs it on the clock`);
        if (!actual) add("warn", "spec-by-hand", `${effect.name}: driven by script, verify it by hand and note it in the spec`);
      } else if (!actual) add("fail", "spec-not-observed", `${effect.name}: nothing moved on ${effect.trigger}`);
      else if (Math.abs((actual.durationMs ?? 0) - effect.durationMs) > effect.durationMs * 0.1) add("fail", "spec-drift", `${effect.name}: spec ${effect.durationMs}ms, browser ${actual.durationMs}ms`);
      else if (actual.easing && await page.evaluate(([a, b]) => { const read = v => { const el = document.createElement("i"); el.style.animationTimingFunction = v; document.body.append(el); const out = getComputedStyle(el).animationTimingFunction; el.remove(); return out; }; return read(a) !== read(b); }, [effect.easing, actual.easing])) add("warn", "spec-drift", `${effect.name}: spec easing ${effect.easing}, browser ${actual.easing}`);
      await page.close();
    }
  }
} finally {
  await browser.close();
}

if (args.out) writeFileSync(args.out, JSON.stringify(report, null, 2));
const failed = issues.filter(i => i.level === "fail");
const show = p => p ? `${p.average} fps, p95 ${p.p95ms}ms` : "not measured";
const went = p => p?.travel ? ` over ${Math.round(p.travel)}px` : " (page does not scroll)";
console.log(`Motion Audit: ${failed.length ? "FAIL" : "PASS"}  (${failed.length} failures, ${issues.length - failed.length} warnings)`);
console.log(`  mobile ${show(report.profiles.mobile?.fps)}${went(report.profiles.mobile)} (CPU ${throttle}x slower) | desktop ${show(report.profiles.desktop?.fps)}${went(report.profiles.desktop)} | blank page ${show(report.baseline)}`);
if (report.choreography) { const c = report.choreography; console.log(`  ${c.screens} phone screens, filled ${c.density.map(d => Math.round(d * 100)).join(" / ")}% | ${c.curves.length} curves, ${c.times.length} durations${c.signature === null ? "" : ` | signature moves ${Math.round(c.signature * 100)}% of the screen`}`); }
for (const i of issues) console.log(`  ${i.level.toUpperCase()}  ${i.id}: ${i.detail}`);
if (!spec) console.log("  No --spec given, so nothing was compared with the design intent.");
process.exitCode = failed.length ? 1 : 0;
