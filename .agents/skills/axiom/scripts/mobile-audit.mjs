#!/usr/bin/env node
// AXIOM Mobile Audit. Opens the page as a touch phone and checks what breaks
// in a hand: overflow, targets, zoom traps, sticky hover, safe areas, contrast.
// Also saves the screenshots that references/critique.md asks you to look at.
//
//   node mobile-audit.mjs <file.html|url> [--shots dir] [--json]
//
// Exit: 0 clean (warnings allowed) | 1 failures | 2 usage
import { existsSync, mkdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { addRules, requirePlaywright, toUrl, parseArgs, open, sheet, walk, MOBILE, DESKTOP } from "./browser.mjs";

const args = parseArgs(process.argv.slice(2), ["json"]);
if (!args._[0]) {
  console.error("Usage: node mobile-audit.mjs <file.html|url> [--shots dir] [--json]");
  process.exit(2);
}
const url = await toUrl(args._[0]);
const issues = [];
const add = (level, id, detail) => issues.push({ level, id, detail });

function overflow() {
  const limit = document.documentElement.clientWidth;
  const over = document.documentElement.scrollWidth - limit;
  if (over <= 1) return null;
  const clipped = el => { for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) if (getComputedStyle(p).overflowX !== "visible") return true; return false; };
  const guilty = [...document.body.querySelectorAll("*")].filter(el => el.getBoundingClientRect().right > limit + 1 && !clipped(el));
  const el = guilty.at(-1);
  return `${over}px wider than the ${limit}px screen${el ? `, from <${el.tagName.toLowerCase()} class="${el.getAttribute("class") ?? ""}">` : ""}`;
}

// Text drawn over other text, or cut by a box. Runs at several sizes.
function collisions() {
  const items = [];
  for (const el of document.body.querySelectorAll("*")) {
    if (!el.checkVisibility() || el.closest("svg, script, style, noscript, [aria-hidden=true], [inert], select") || ![...el.childNodes].some(n => n.nodeType === 3 && n.data.trim())) continue;
    const s = getComputedStyle(el);
    if (s.visibility === "hidden" || s.clipPath !== "none") continue;
    let faint = false, floating = false, cut = null;
    const windows = []; // boxes that hide whatever leaves them
    for (let p = el; p && p !== document.body; p = p.parentElement) {
      const q = getComputedStyle(p);
      if (+q.opacity < 0.2) faint = true;
      if (["fixed", "sticky"].includes(q.position)) floating = true;
      if (q.clipPath !== "none") faint = true;
      if (p !== el && ["hidden", "clip"].includes(q.overflowY)) windows.push(p.getBoundingClientRect());
      if (!cut && p !== el && ["hidden", "clip"].includes(q.overflowX) && p.getBoundingClientRect().width > 40) cut = p.getBoundingClientRect();
    }
    if (faint || floating) continue;
    const range = document.createRange(); range.selectNodeContents(el);
    const size = parseFloat(s.fontSize);
    // Letters fill less than the line box, so shrink each line before comparing.
    const lines = [...range.getClientRects()].filter(r => r.width > 6 && r.height > 6).map(r => ({ l: r.left, r: r.right, t: r.top + r.height / 2 - size * 0.32, b: r.top + r.height / 2 + size * 0.32 }));
    if (!lines.length) continue;
    const label = `"${el.textContent.trim().replace(/\s+/g, " ").slice(0, 26)}"`;
    if (lines[0].r < 0 || lines[0].l > innerWidth) continue;
    const seen = lines.map(l => windows.reduce((a, w) => ({ l: Math.max(a.l, w.left), r: Math.min(a.r, w.right), t: Math.max(a.t, w.top), b: Math.min(a.b, w.bottom) }), l)).filter(l => l.r - l.l > 2 && l.b - l.t > 2);
    items.push({ el, seen, label, cut: cut && cut.width > 1 && cut.height > 1 && lines.some(l => (l.r > cut.right + 3 && l.l < cut.right) || (l.l < cut.left - 3 && l.r > cut.left) || (l.b > cut.bottom + 3 && l.t < cut.bottom)) });
  }
  const over = [];
  items.forEach((a, i) => items.slice(i + 1).forEach(b => {
    if (over.length > 3 || a.el.contains(b.el) || b.el.contains(a.el)) return;
    for (const p of a.seen) for (const q of b.seen) {
      const w = Math.min(p.r, q.r) - Math.max(p.l, q.l), h = Math.min(p.b, q.b) - Math.max(p.t, q.t);
      if (w > 4 && h > 3 && w * h > 0.12 * Math.min((p.r - p.l) * (p.b - p.t), (q.r - q.l) * (q.b - q.t))) { over.push(`${a.label} and ${b.label}`); return; }
    }
  }));
  return { over: [...new Set(over)], cut: items.filter(i => i.cut).map(i => i.label) };
}

// Whose is the spot under the finger? Letters taller than their row reach into the next
// one, and then the lower half of a word chooses its neighbour. Touches the body of every
// control's own letters at three heights, in the middle of the screen.
async function aim() {
  const CONTROL = "a[href], button, input:not([type=hidden]), select, textarea, summary, label, [role=button], [role=tab], [role=switch], [role=radio], [role=checkbox], [role=option], [role=menuitem]";
  const owner = el => { const c = el?.closest?.(CONTROL); return c?.matches("label") ? c.control ?? c : c ?? null; };
  const name = el => `"${(el.textContent.trim() || el.getAttribute("aria-label") || el.value || el.name || el.tagName).replace(/\s+/g, " ").trim().slice(0, 28)}"`;
  const shown = el => el.checkVisibility({ opacityProperty: true, visibilityProperty: true });
  const turned = el => { for (let p = el; p && p !== document.body; p = p.parentElement) { const s = getComputedStyle(p), m = s.transform === "none" ? null : new DOMMatrix(s.transform); if (s.writingMode !== "horizontal-tb" || (m && (Math.abs(m.b) > 0.02 || Math.abs(m.c) > 0.02))) return true; } return false; };
  const live = el => { const r = el.getBoundingClientRect(); return r.width > 6 && r.height > 6 && shown(el) && !el.disabled && !el.closest("[inert], [aria-hidden=true]") && getComputedStyle(el).pointerEvents !== "none"; };
  const pen = new OffscreenCanvas(1, 1).getContext("2d"), frame = () => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)));
  const room = document.querySelector("dialog[open], [popover]:popover-open") ?? document, wrong = [], covered = [], home = scrollY;
  for (const el of [...room.querySelectorAll(CONTROL)].slice(0, 80)) {
    if (!live(el)) continue;
    el.scrollIntoView({ block: "center", inline: "nearest", behavior: "instant" }); await frame();
    if (!live(el)) continue;
    const spots = [], texts = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    while (texts.nextNode()) {
      const node = texts.currentNode, box = node.parentElement; if (!node.data.trim() || !shown(box) || turned(box)) continue;
      const s = getComputedStyle(box), range = document.createRange(); range.selectNodeContents(node);
      // The box of a text is as tall as its font says. The letters stand on the baseline inside it.
      pen.font = `${s.fontStyle} ${s.fontWeight} ${s.fontSize} ${s.fontFamily}`;
      const m = pen.measureText(/\p{Ll}/u.test(node.data) && s.textTransform !== "uppercase" ? "x" : "H");
      for (const r of range.getClientRects()) if (r.width > 6 && r.height > 6) {
        const k = r.height / (m.fontBoundingBoxAscent + m.fontBoundingBoxDescent), base = r.top + m.fontBoundingBoxAscent * k;
        for (const y of [0.1, 0.5, 0.9]) for (const x of [0.15, 0.5, 0.85]) spots.push([r.left + r.width * x, base - m.actualBoundingBoxAscent * k * (1 - y)]);
      }
    }
    if (!spots.length) { const r = el.getBoundingClientRect(); spots.push([r.left + r.width / 2, r.top + r.height / 2]); }
    const hits = spots.filter(([x, y]) => x > 0 && y > 0 && x < innerWidth && y < innerHeight).map(([x, y]) => document.elementFromPoint(x, y));
    // The same words on both means a second layer of the same control, not a neighbour.
    const other = hits.map(owner).filter(o => o && o !== owner(el) && !o.contains(el) && !el.contains(o) && name(o) !== name(el));
    if (other.length) wrong.push(`${name(el)} takes ${name(other[0])}`);
    else if (hits.length && hits.filter(h => !owner(h)).length > hits.length / 2) { const lid = hits.find(h => h && !owner(h)); covered.push(`${name(el)} under <${lid ? `${lid.tagName.toLowerCase()} class="${lid.getAttribute("class") ?? ""}"` : "nothing"}>`); }
  }
  scrollTo({ top: home, behavior: "instant" });
  return { wrong, covered };
}

function inspect() {
  const out = [];
  const add = (level, id, detail) => out.push({ level, id, detail: detail.replace(/\s+/g, " ").slice(0, 180) });
  const style = el => getComputedStyle(el);
  const text = el => (el.textContent ?? "").replace(/\s+/g, " ").trim();
  const label = el => `<${el.tagName.toLowerCase()}> "${(text(el) || el.getAttribute("aria-label") || el.getAttribute("name") || el.className || "").toString().slice(0, 32)}"`;
  const visible = el => {
    const b = el.getBoundingClientRect(), s = style(el);
    return b.width > 1 && b.height > 1 && s.visibility !== "hidden" && !el.closest("[inert], [aria-hidden=true]") && s.clipPath !== "inset(50%)";
  };

  const viewport = document.querySelector("meta[name=viewport]")?.content ?? "";
  if (!/width\s*=\s*device-width/.test(viewport)) add("fail", "viewport-meta", "missing <meta name=viewport content=\"width=device-width, initial-scale=1\">");
  if (/user-scalable\s*=\s*(no|0)|maximum-scale\s*=\s*1(\.0*)?(\D|$)/.test(viewport)) add("fail", "zoom-blocked", viewport);

  // Targets. WCAG 2.5.8 sets 24px with a spacing exception; 44px is the thumb floor.
  const targets = [...document.querySelectorAll("a[href], button, input:not([type=hidden]), select, textarea, summary, [role=button], [role=tab], [role=switch]")].filter(visible);
  const inline = el => el.matches("a") && style(el).display === "inline" && el.closest("p, li, dd, blockquote, figcaption, small") && text(el.closest("p, li, dd, blockquote, figcaption, small")).length > text(el).length + 8;
  // A wrapping or associated label extends the target.
  const area = el => { const rects = [el, ...(el.labels ?? [])].map(n => n.getBoundingClientRect()); return { w: Math.max(...rects.map(r => r.width)), h: Math.max(...rects.map(r => r.height)) }; };
  const centre = el => { const b = el.getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2]; };
  const tiny = [], small = [];
  for (const el of targets) {
    if (inline(el)) continue;
    const { w, h } = area(el);
    if (w < 24 || h < 24) {
      const [x, y] = centre(el);
      const crowded = targets.some(o => { if (o === el || o.contains(el) || el.contains(o)) return false; const [a, b] = centre(o); return Math.hypot(a - x, b - y) < 24; });
      (crowded ? tiny : small).push(`${label(el)} ${Math.round(w)}x${Math.round(h)}`);
    } else if (h < 43.5 || w < 43.5) small.push(`${label(el)} ${Math.round(w)}x${Math.round(h)}`);
  }
  if (tiny.length) add("fail", "target-under-24px", `${tiny.length}x: ${tiny.slice(0, 4).join(", ")}`);
  if (small.length) add("warn", "target-under-44px", `${small.length}x: ${small.slice(0, 4).join(", ")}`);

  // Forms
  const fields = targets.filter(el => el.matches("input:not([type=checkbox]):not([type=radio]):not([type=range]):not([type=submit]):not([type=button]), select, textarea"));
  const zoomers = fields.filter(el => parseFloat(style(el).fontSize) < 16);
  if (zoomers.length) add("fail", "ios-focus-zoom", `${zoomers.length} field(s) under 16px make iOS zoom on focus: ${label(zoomers[0])}`);
  const unlabelled = fields.filter(el => !el.labels?.length && !el.getAttribute("aria-label") && !el.getAttribute("aria-labelledby"));
  if (unlabelled.length) add("fail", "field-without-label", unlabelled.slice(0, 3).map(label).join(", "));
  const keyboard = fields.filter(el => el.matches("input") && el.type === "text" && !el.inputMode && /mail|phone|tel|zip|postal|amount|otp|code/i.test(`${el.name} ${el.id}`));
  if (keyboard.length) add("warn", "wrong-keyboard", `set type or inputmode: ${keyboard.slice(0, 3).map(label).join(", ")}`);

  // Stylesheet rules that only fail on a real phone
  const rules = [];
  const collect = (list, media) => { for (const r of list) {
    if (r.cssRules?.length && !r.selectorText) collect(r.cssRules, `${media} ${r.conditionText ?? r.media?.mediaText ?? ""}`);
    if (r.selectorText) { rules.push([r, media]); if (r.cssRules?.length) collect(r.cssRules, media); }
  } };
  let opaque = 0;
  for (const sheet of document.styleSheets) { try { collect(sheet.cssRules, ""); } catch { opaque++; } }
  if (opaque) add("warn", "unreadable-css", `${opaque} cross-origin stylesheet(s) could not be checked`);
  const matches = selector => { try { return !!document.querySelector(selector.replace(/::?(hover|focus-visible|focus|active|before|after)\b/g, "") || "*"); } catch { return false; } };
  const sticky = rules.filter(([r, media]) => /:hover/.test(r.selectorText) && !/hover:\s*hover|any-hover/.test(media) && matches(r.selectorText));
  if (sticky.length) add("warn", "sticky-hover", `${sticky.length} :hover rule(s) outside @media (hover: hover) stay stuck after a tap: ${sticky.slice(0, 3).map(([r]) => r.selectorText).join(", ")}`);
  const vh = rules.filter(([r]) => /(^|[;\s])(min-)?height:\s*100vh/.test(r.style.cssText) && matches(r.selectorText));
  if (vh.length) add("warn", "100vh", `browser chrome covers the bottom; use 100svh or 100dvh: ${vh.slice(0, 3).map(([r]) => r.selectorText).join(", ")}`);
  const pinned = [...document.querySelectorAll("body *")].filter(el => visible(el) && style(el).position === "fixed" && Math.abs(el.getBoundingClientRect().bottom - innerHeight) < 2 && el.getBoundingClientRect().top > 40);
  const cssText = rules.map(([r]) => r.style.cssText).join(" ");
  if (pinned.length && !/safe-area-inset-bottom/.test(cssText)) add("fail", "safe-area", `${label(pinned[0])} sits under the home indicator; pad with env(safe-area-inset-bottom)`);
  if (pinned.length && !/viewport-fit\s*=\s*cover/.test(viewport)) add("warn", "viewport-fit", "env(safe-area-inset-*) stays 0 without viewport-fit=cover");

  // Text size and contrast on solid grounds
  const canvas = Object.assign(document.createElement("canvas"), { width: 1, height: 1 }).getContext("2d", { willReadFrequently: true });
  const rgba = css => { canvas.clearRect(0, 0, 1, 1); canvas.fillStyle = css; canvas.fillRect(0, 0, 1, 1); const d = canvas.getImageData(0, 0, 1, 1).data; return [d[0], d[1], d[2], d[3] / 255]; };
  const lum = c => { const [r, g, b] = c.map(v => (v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const over = (top, under) => [0, 1, 2].map(i => top[i] * top[3] + under[i] * (1 - top[3]));
  const groundOf = el => {
    const stack = [];
    for (let p = el; p; p = p.parentElement) {
      const s = style(p);
      if (s.backgroundImage !== "none" || s.mixBlendMode !== "normal" || p.matches("canvas, video") || (p !== el && ["fixed", "absolute", "sticky"].includes(s.position) && rgba(s.backgroundColor)[3] < 0.95)) return null;
      const c = rgba(s.backgroundColor);
      stack.push(c);
      if (c[3] > 0.99) break;
    }
    return stack.reverse().reduce((under, top) => over(top, under), [255, 255, 255]);
  };
  const small12 = [], faint = [], unpainted = [];
  for (const el of document.body.querySelectorAll("*")) {
    if (!visible(el) || el.closest("svg, script, style, noscript") || ![...el.childNodes].some(n => n.nodeType === 3 && n.data.trim())) continue;
    const s = style(el), size = parseFloat(s.fontSize);
    if (size < 12) small12.push(`${label(el)} ${size}px`);
    if (parseFloat(s.opacity) < 1 || el.matches(":disabled")) continue;
    const ground = groundOf(el);
    if (!ground) continue;
    if (rgba(s.color)[3] < 0.05) { unpainted.push(label(el)); continue; } // drawn by a canvas or a clip
    const [a, b] = [lum(over(rgba(s.color), ground)), lum(ground)].sort((x, y) => y - x);
    const ratio = (a + 0.05) / (b + 0.05), need = size >= 24 || (size >= 18.66 && +s.fontWeight >= 700) ? 3 : 4.5;
    if (ratio < need - 0.01) faint.push(`${label(el)} ${ratio.toFixed(2)}:1 needs ${need}`);
  }
  if (small12.length) add("warn", "text-under-12px", `${small12.length}x: ${small12.slice(0, 3).join(", ")}`);
  if (faint.length) add("fail", "contrast", `${faint.length}x: ${faint.slice(0, 4).join(", ")}`);
  if (unpainted.length) add("warn", "contrast-by-eye", `transparent text, check the screenshot: ${unpainted.slice(0, 3).join(", ")}`);
  return out;
}

const browser = await requirePlaywright().launch();
const shots = args.shots;
if (shots) mkdirSync(shots, { recursive: true });
const saved = [];
const crash = async (page, where) => {
  const { over, cut } = await page.evaluate(collisions);
  if (over.length && !issues.some(i => i.id === "text-overlap")) add("fail", "text-overlap", `${where}: ${over.slice(0, 2).join("; ")}`);
  if (cut.length && !issues.some(i => i.id === "text-cut")) add("warn", "text-cut", `${where}: ${cut.slice(0, 3).join(", ")}; fine only if the crop is meant`);
};
const touch = async (page, where) => {
  const { wrong, covered } = await page.evaluate(aim);
  if (wrong.length) add("fail", "wrong-target", `${where}${wrong.length}x a finger on ${wrong.slice(0, 3).join("; ")}. Letters reach out of their row: let the row take the touch (pointer-events: none on what is inside)`);
  if (covered.length) add("warn", "covered-control", `${where}${covered.slice(0, 3).join("; ")}; fine only if that layer passes the touch on`);
};
// A page that lays itself out in script needs a moment after its size changed.
const resize = async (page, size) => { await page.setViewportSize(size); await page.waitForTimeout(350); };
const shoot = async (page, name, options = {}) => {
  if (!shots) return;
  const path = join(shots, `${name}.png`);
  await page.screenshot({ path, ...options });
  saved.push(path);
};
try {
  const phone = await browser.newPage(MOBILE);
  await open(phone, url);
  await shoot(phone, "mobile-first-screen");
  await walk(phone);
  issues.push(...await phone.evaluate(inspect));
  await crash(phone, "phone");
  if (shots) {
    // What a visitor meets while scrolling. Effects are true here, unlike in the
    // full-page picture, where scroll-driven parts are frozen and fixed bars hidden.
    const screens = await phone.evaluate(() => Math.ceil(document.documentElement.scrollHeight / innerHeight));
    for (let i = 1; i < Math.min(screens, 8); i++) {
      await phone.evaluate(async n => { scrollTo({ top: innerHeight * 0.9 * n, behavior: "instant" }); await new Promise(done => setTimeout(done, 250)); }, i);
      await shoot(phone, `mobile-screen-${i + 1}`);
    }
    await phone.evaluate(() => { scrollTo({ top: 0, behavior: "instant" }); for (const el of document.body.querySelectorAll("*")) if (getComputedStyle(el).position === "fixed") el.dataset.axiomHidden = el.style.visibility || " "; });
    await addRules(phone, "[data-axiom-hidden]{visibility:hidden!important}");
    await shoot(phone, "mobile-full", { fullPage: true });
    await phone.evaluate(() => { document.adoptedStyleSheets = document.adoptedStyleSheets.slice(0, -1); });
  }
  // The first visit has browser bars: 664 of the 844px are left. Pages that shed
  // things there tend to shed the one line that says what they are.
  {
    const words = () => phone.evaluate(() => { scrollTo({ top: 0, behavior: "instant" }); window.__axiomSeen = [...document.querySelectorAll("h1,h2,p,a,button,li,label,span,div")].filter(el => [...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim().length > 1) && el.checkVisibility({ opacityProperty: true, visibilityProperty: true }) && (b => b.width > 1 && b.height > 1 && b.top < innerHeight && b.bottom > 0 && b.right > 0 && b.left < innerWidth)(el.getBoundingClientRect())); });
    await words();
    await resize(phone, { width: 390, height: 664 });
    const gone = await phone.evaluate(() => window.__axiomSeen.filter(el => el.isConnected && !el.checkVisibility()).map(el => el.textContent.trim().replace(/\s+/g, " ")).filter(t => t.length > 11));
    if (gone.length) add("warn", "hidden-by-browser-bars", `at 390x664, how phones open a link, this is gone: "${gone[0].slice(0, 60)}"`);
    await phone.evaluate(() => scrollTo({ top: 0, behavior: "instant" }));
    await shoot(phone, "mobile-first-screen-bars");
    await touch(phone, "");
    await resize(phone, MOBILE.viewport);
  }
  // Sheets and menus are where the task gets finished, so open each one too.
  const panels = await phone.locator("dialog:not([open]), [popover]").count();
  for (let i = 0; i < Math.min(panels, 4); i++) {
    const panel = phone.locator("dialog:not([open]), [popover]").nth(i);
    const label = await panel.evaluate(el => `${el.tagName.toLowerCase()}${el.id ? `#${el.id}` : ""}`);
    if (!await panel.evaluate(el => { try { el.showModal ? el.showModal() : el.showPopover(); return true; } catch { return false; } })) continue;
    await phone.waitForTimeout(500);
    const known = new Set(issues.map(x => x.id + x.detail));
    issues.push(...(await phone.evaluate(inspect)).filter(x => !known.has(x.id + x.detail)).map(x => ({ ...x, detail: `with ${label} open: ${x.detail}` })));
    await shoot(phone, `mobile-panel-${i + 1}`);
    await touch(phone, `with ${label} open: `);
    // Close by element, since an open dialog no longer matches the selector.
    await phone.evaluate(() => { for (const el of document.querySelectorAll("dialog[open]")) el.close(); for (const el of document.querySelectorAll("[popover]")) if (el.matches(":popover-open")) el.hidePopover(); });
    await phone.waitForTimeout(50);
  }
  for (const width of [320, 360, 430]) {
    await resize(phone, { width, height: 780 });
    const wide = await phone.evaluate(overflow);
    if (wide) { add("fail", "horizontal-overflow", wide); break; }
    if (width === 320) await crash(phone, "320px phone");
  }
  await resize(phone, { width: 844, height: 390 });
  const wide = await phone.evaluate(overflow);
  if (wide) add("fail", "landscape-overflow", wide);
  await phone.evaluate(() => scrollTo(0, 0));
  await shoot(phone, "mobile-landscape");
  {
    const desk = await browser.newPage(DESKTOP);
    await open(desk, url);
    await shoot(desk, "desktop-first-screen");
    await walk(desk);
    await crash(desk, "desktop");
    await resize(desk, { width: 820, height: 1100 });
    await crash(desk, "820px tablet");
    await desk.evaluate(() => scrollTo(0, 0));
    await shoot(desk, "tablet-first-screen");
    // Between the sizes everybody tests: small laptops, turned tablets, half a window.
    for (const width of [1180, 1024, 900, 768, 640]) {
      await resize(desk, { width, height: 800 });
      const wide = await desk.evaluate(overflow);
      if (wide) { add("fail", "horizontal-overflow", wide); break; }
    }
    await resize(desk, DESKTOP.viewport);
    await shoot(desk, "desktop-full", { fullPage: true });
    if (shots) {
      // Two sheets show every screen for the price of three single pictures.
      const long = await desk.evaluate(() => document.documentElement.scrollHeight), file = name => join(shots, `${name}.png`);
      const part = (name, width, height, from) => existsSync(file(name)) && saved.includes(file(name)) ? [{ png: readFileSync(file(name)), name: `${name}${from ? ", further down" : ""}`, width, height, from }] : [];
      const hand = ["mobile-first-screen-bars", ...[2, 3, 4, 5, 6, 7, 8].map(n => `mobile-screen-${n}`), ...[1, 2, 3, 4].map(n => `mobile-panel-${n}`)];
      const wide = [...part("desktop-first-screen", 800, 500), ...part("tablet-first-screen", 373, 500), ...part("mobile-landscape", 395, 183), ...Array.from({ length: Math.min(8, Math.ceil(long / 1600)) }, (_, i) => part("desktop-full", 391, Math.min(500, Math.ceil((long - i * 1600) / 3.2)), i * 500)).flat()];
      for (const [name, frames] of [["sheet-phone", hand.flatMap(n => part(n, 390, n.endsWith("bars") ? 664 : 844))], ["sheet-wide", wide]]) { await sheet(browser, frames, file(name)); saved.unshift(file(name)); }
    }
  }
} finally {
  await browser.close();
}

const failed = issues.filter(i => i.level === "fail");
if (args.json) console.log(JSON.stringify({ url, issues, screenshots: saved }, null, 2));
else {
  console.log(`Mobile Audit: ${failed.length ? "FAIL" : "PASS"}  (${failed.length} failures, ${issues.length - failed.length} warnings)`);
  for (const i of issues.sort((a, b) => a.level.localeCompare(b.level))) console.log(`  ${i.level.toUpperCase()}  ${i.id}: ${i.detail}`);
  for (const path of saved) console.log(`  shot  ${path}`);
}
process.exitCode = failed.length ? 1 : 0;
