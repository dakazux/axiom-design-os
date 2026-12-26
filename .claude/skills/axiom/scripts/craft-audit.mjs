#!/usr/bin/env node
// AXIOM Craft Audit: type, weight, stability, language and honesty, measured on
// the running page at phone and desktop size.
//
//   node craft-audit.mjs <file.html|url> [--json]
//
// Exit: 0 clean (warnings allowed) | 1 failures | 2 usage
import { requirePlaywright, toUrl, parseArgs, open, walk, MOBILE, DESKTOP } from "./browser.mjs";

const args = parseArgs(process.argv.slice(2), ["json"]);
if (!args._[0]) { console.error("Usage: node craft-audit.mjs <file.html|url> [--json]"); process.exit(2); }
const url = await toUrl(args._[0]);
const issues = [];
const add = (level, area, id, detail) => { if (!issues.some(i => i.id === id)) issues.push({ level, area, id, detail: String(detail).replace(/\s+/g, " ").slice(0, 200) }); };
const kb = n => `${Math.round(n / 1024)}KB`;

function readType(name) {
  const out = [], text = el => el.textContent.replace(/\s+/g, " ").trim();
  const wide = [], narrow = [], tight = [], loose = [];
  for (const el of document.querySelectorAll("p, li, dd, blockquote")) {
    const t = text(el), s = getComputedStyle(el), size = parseFloat(s.fontSize);
    if (t.length < 90 || !el.getClientRects().length || el.querySelector("p, li, div, ul")) continue;
    const range = document.createRange(); range.selectNodeContents(el);
    const tops = new Set([...range.getClientRects()].filter(r => r.width > 2).map(r => Math.round(r.top / 4)));
    if (tops.size < 3) continue;
    const measure = t.length / (tops.size - 0.4), leading = (parseFloat(s.lineHeight) || size * 1.2) / size;
    // Longer lines need more leading for the eye to find the next one. House
    // formula, not a standard: 30 characters 1.3, 65 characters 1.5.
    const ideal = 1.3 + (Math.min(80, Math.max(30, measure)) - 30) * 0.0057;
    const label = `"${t.slice(0, 28)}..." ${Math.round(measure)} characters, leading ${leading.toFixed(2)}`;
    if (measure > 82) wide.push(label);
    if (measure < 26) narrow.push(label);
    if (leading < ideal - 0.17) tight.push(`${label}, try ${ideal.toFixed(2)}`);
    if (leading > ideal + 0.35) loose.push(`${label}, try ${ideal.toFixed(2)}`);
  }
  if (wide.length) out.push(["warn", "type", "line-too-long", `${name}: ${wide.length}x, ${wide[0]}. Aim for 45-75`]);
  if (narrow.length) out.push(["warn", "type", "line-too-short", `${name}: ${narrow.length}x, ${narrow[0]}`]);
  if (tight.length) out.push(["warn", "type", "leading-tight", `${name}: ${tight.length}x, ${tight[0]}`]);
  if (loose.length) out.push(["warn", "type", "leading-loose", `${name}: ${loose.length}x, ${loose[0]}`]);
  if ([...document.querySelectorAll("h1, h2, p")].some(el => getComputedStyle(el).fontOpticalSizing === "none")) out.push(["warn", "type", "optical-size-off", "font-optical-sizing: none; the browser default picks the right drawing for each size"]);
  const faces = new Map();
  for (const sheet of document.styleSheets) try { for (const r of sheet.cssRules) if (r.constructor.name === "CSSFontFaceRule" && /url\(/.test(r.style.getPropertyValue("src"))) { const d = r.style.getPropertyValue("font-display"); faces.set(r.style.getPropertyValue("font-family"), d); } } catch {}
  const blocking = [...faces].filter(([, d]) => !d || d === "auto" || d === "block");
  if (blocking.length) out.push(["warn", "type", "font-display", `${blocking[0][0]} hides text while loading; use swap, or optional with preload`]);
  return out;
}

function readHonesty() {
  const out = [], text = el => (el.textContent ?? "").replace(/\s+/g, " ").trim();
  if (!document.documentElement.lang) out.push(["fail", "language", "lang-missing", "<html lang> is empty: wrong hyphenation, uppercase and screen reader voice"]);
  const sold = [...document.querySelectorAll("input[type=checkbox]:checked, [role=switch][aria-checked=true]")].find(el => /newsletter|marketing|offers|partners|bülten|kampanya|pazarlama|ticari ileti|haberdar|insurance|sigorta/i.test([...(el.labels ?? [])].map(text).join(" ") + (el.getAttribute("aria-label") ?? "") + el.name));
  if (sold) out.push(["fail", "honesty", "preselected-consent", "a marketing or paid extra is switched on before the visitor chose it"]);
  const shame = [...document.querySelectorAll("a, button")].find(el => /^no,? thanks,? i|i (don['’]t|do not) (want|like|need) (to )?(save|sav|better|discount|grow|free)|i hate |hayır,.*(istemiyorum|sevmiyorum|kaçırmak)/i.test(text(el)));
  if (shame) out.push(["fail", "honesty", "confirmshaming", `"${text(shame)}"`]);
  const bait = [...document.querySelectorAll("p, span, div, strong")].find(el => !el.children.length && /\b\d+ (people|others) (are )?(viewing|looking)|only \d+ left|şu an \d+ kişi|son \d+ ürün/i.test(text(el)));
  if (bait) out.push(["warn", "honesty", "pressure-claim", `"${text(bait)}" must be true and live, or go`]);
  return out;
}

function readLayout() {
  const clipped = [...document.querySelectorAll("button, a, h1, h2, h3, label, p, li")].filter(el => {
    const s = getComputedStyle(el);
    return el.clientWidth > 0 && s.overflowX !== "visible" && s.overflowX !== "auto" && s.overflowX !== "scroll" && el.scrollWidth > el.clientWidth + 2;
  });
  const limit = document.documentElement.clientWidth;
  const contained = el => { for (let p = el; p && p !== document.body; p = p.parentElement) if (getComputedStyle(p).overflowX !== "visible" || (p !== el && p.tagName === "svg")) return true; return false; };
  const culprit = [...document.body.querySelectorAll("*")].filter(el => { const r = el.getBoundingClientRect(); return (r.right > limit + 1 || r.left < -1) && r.width > 0 && getComputedStyle(el).position !== "fixed" && !contained(el); }).at(-1);
  return { culprit: culprit ? `"${culprit.textContent.trim().slice(0, 30)}"` : "a fixed or clipped part", over: document.documentElement.scrollWidth - document.documentElement.clientWidth, clipped: clipped.slice(0, 2).map(el => el.textContent.trim().slice(0, 28)) };
}

const browser = await requirePlaywright().launch();
try {
  const phoneJob = (async () => {
    const page = await browser.newPage(MOBILE);
    const requests = [];
    page.on("requestfinished", async r => {
      const promise = (async () => {
        const [sizes, response] = await Promise.all([r.sizes().catch(() => null), r.response().catch(() => null)]);
        const bytes = sizes?.responseBodySize || (await response?.body().catch(() => null))?.length || 0;
        return { url: r.url(), kind: r.resourceType(), type: response?.headers()["content-type"] ?? "", bytes };
      })();
      requests.push(promise);
    });
    await page.addInitScript(() => { window.__cls = 0; new PerformanceObserver(list => { for (const e of list.getEntries()) if (!e.hadRecentInput) window.__cls += e.value; }).observe({ type: "layout-shift", buffered: true }); });
    await open(page, url);
    await walk(page);
    const found = [...await page.evaluate(readType, "phone"), ...await page.evaluate(readHonesty)];
    const cls = await page.evaluate(() => window.__cls);
    if (cls > 0.1) found.push(["fail", "stability", "layout-shift", `CLS ${cls.toFixed(2)}, limit 0.1; reserve space for images and fonts`]);

    // Which fonts really drew the headline? A second one means missing glyphs.
    const cdp = await page.context().newCDPSession(page);
    await cdp.send("DOM.enable"); await cdp.send("CSS.enable");
    const { root } = await cdp.send("DOM.getDocument");
    for (const selector of ["h1", "h2", "p"]) {
      const { nodeId } = await cdp.send("DOM.querySelector", { nodeId: root.nodeId, selector });
      if (!nodeId) continue;
      const { fonts } = await cdp.send("CSS.getPlatformFontsForNode", { nodeId });
      const plain = await page.locator(selector).first().evaluate(el => ![...el.querySelectorAll("*")].some(c => getComputedStyle(c).fontFamily !== getComputedStyle(el).fontFamily));
      const families = new Set(fonts.map(f => f.familyName));
      if (plain && families.size > 1) found.push(["fail", "type", "missing-glyphs", `first ${selector} is drawn with ${[...families].join(" + ")}; the subset lacks some letters`]);
    }

    const loaded = await Promise.all(requests), sum = list => list.reduce((n, r) => n + r.bytes, 0);
    const total = sum(loaded), js = loaded.filter(r => r.kind === "script"), fonts = loaded.filter(r => r.kind === "font");
    if (total > 2 * 2 ** 20) found.push(["fail", "weight", "page-over-2mb", kb(total)]);
    else if (total > 2 ** 20) found.push(["warn", "weight", "page-over-1mb", kb(total)]);
    if (sum(js) > 170 * 1024) found.push(["warn", "weight", "script-weight", `${kb(sum(js))} as served, budget 170KB compressed`]);
    if (sum(fonts) > 120 * 1024) found.push(["warn", "weight", "font-weight", `${kb(sum(fonts))} in ${fonts.length} files, budget 120KB; subset them`]);
    const old = loaded.filter(r => r.kind === "image" && /png|jpe?g|gif/.test(r.type || r.url) && r.bytes > 100 * 1024);
    if (old.length) found.push(["warn", "weight", "image-format", `${old.length} image(s) over 100KB as PNG/JPEG; use AVIF or WebP`]);
    const hosts = /^https?:/.test(url) ? new Set(loaded.filter(r => /^https?:/.test(r.url)).map(r => new URL(r.url).host).filter(h => h !== new URL(url).host)) : new Set(loaded.filter(r => /^https?:/.test(r.url)).map(r => new URL(r.url).host));
    if (hosts.size > 3) found.push(["warn", "weight", "third-parties", `${hosts.size} other hosts: ${[...hosts].slice(0, 4).join(", ")}`]);

    // Would the layout survive another language?
    const before = await page.evaluate(readLayout);
    await page.evaluate(() => { document.documentElement.dir = "rtl"; });
    const rtl = await page.evaluate(readLayout);
    if (before.over <= 1 && rtl.over > 1) found.push(["warn", "language", "rtl-overflow", `too wide when mirrored, at ${rtl.culprit}; use logical properties`]);
    await page.evaluate(() => {
      document.documentElement.dir = "ltr";
      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT), nodes = [];
      while (walker.nextNode()) if (walker.currentNode.data.trim().length > 2 && !walker.currentNode.parentElement.closest("script, style, svg")) nodes.push(walker.currentNode);
      for (const n of nodes) n.data = n.data.replace(/(\p{L}{3,})/gu, w => w + w.slice(-Math.ceil(w.length * 0.35)));
    });
    const long = await page.evaluate(readLayout);
    if (before.over <= 1 && long.over > 1) found.push(["warn", "language", "long-text-overflow", `too wide when words are 35% longer, at ${long.culprit}`]);
    const cut = long.clipped.filter(t => !before.clipped.includes(t));
    if (cut.length) found.push(["warn", "language", "long-text-clipped", cut.join(" | ")]);
    return { found, stats: `${kb(total)} total, ${kb(sum(js))} script, ${kb(sum(fonts))} fonts, ${loaded.length} requests, CLS ${cls.toFixed(2)}` };
  })();
  const deskJob = (async () => { const page = await browser.newPage(DESKTOP); await open(page, url); return page.evaluate(readType, "desktop"); })();
  const [phone, desk] = await Promise.all([phoneJob, deskJob]);
  for (const i of [...phone.found, ...desk]) add(...i);
  var stats = phone.stats;
} finally { await browser.close(); }

const failed = issues.filter(i => i.level === "fail").length;
if (args.json) console.log(JSON.stringify({ url, stats, issues }, null, 2));
else {
  console.log(`Craft Audit: ${failed ? "FAIL" : "PASS"}  (${failed} failures, ${issues.length - failed} warnings)\n  ${stats}`);
  for (const i of issues.sort((a, b) => a.level.localeCompare(b.level))) console.log(`  ${i.level.toUpperCase()}  ${i.area}/${i.id}: ${i.detail}`);
}
process.exitCode = failed ? 1 : 0;
