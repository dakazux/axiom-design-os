#!/usr/bin/env node
// AXIOM Vitals Audit: speed, stability and weight on a slow phone.
//
//   node vitals-audit.mjs <file.html|url> [--field] [--budget page=600,script=80,font=60,image=300] [--json]
//
// The lab part loads the page on a throttled phone, scrolls it and taps things.
// It cannot replace visitors: Google judges the 75th percentile of real visits.
// --field adds those from the Chrome UX Report. It needs CRUX_API_KEY and sends
// the public URL to Google.
// --budget (KB) is a promise made before building; breaking it fails.
// Grams of CO2e follow the Sustainable Web Design Model v4 with the constants of
// @tgwf/co2: transferred bytes only, world average electricity. An estimate for
// comparing two versions of a page, not a measurement.
// Limits for LCP, INP and CLS are the ones in Google's web-vitals library.
// Exit: 0 clean (warnings allowed) | 1 failures | 2 usage
import { pathToFileURL } from "node:url";
import { requirePlaywright, toUrl, parseArgs, open, walk, MOBILE } from "./browser.mjs";

const LIMITS = { LCP: [2500, 4000], INP: [200, 500], CLS: [0.1, 0.25] };
const KB = 1024;
// Weight is the part of a page's energy use that design decides, so it is a budget.
const BUDGET = { page: [1536 * KB, 2048 * KB], script: 170 * KB, font: 120 * KB, image: 1024 * KB, thirdParties: 3 };
// kWh per GB, use plus manufacture: data centre 0.055 + 0.012, network 0.059 + 0.013, device 0.080 + 0.081.
const KWH_PER_GB = 0.3, GRAMS_PER_KWH = 494;
export const grams = bytes => bytes / 1e9 * KWH_PER_GB * GRAMS_PER_KWH;
const kb = n => `${Math.round(n / KB)}KB`;
const say = (name, v) => v == null ? "not measured" : name === "CLS" ? v.toFixed(2) : v >= 1000 ? `${(v / 1000).toFixed(1)}s` : `${Math.round(v)}ms`;

/** p75 per metric from a CrUX record. CLS arrives as a string. */
export function readField(json) {
  const p75 = name => { const v = json.record?.metrics?.[name]?.percentiles?.p75; return v === undefined ? null : +v; };
  return { LCP: p75("largest_contentful_paint"), INP: p75("interaction_to_next_paint"), CLS: p75("cumulative_layout_shift") };
}
export function judge(where, metrics) {
  return Object.entries(metrics).flatMap(([name, v]) => v == null || v <= LIMITS[name][0] ? [] : [{ level: v > LIMITS[name][1] ? "fail" : "warn", id: `${where}-${name.toLowerCase()}`, detail: `${name} ${say(name, v)}, good is up to ${say(name, LIMITS[name][0])}` }]);
}
async function field(url) {
  const ask = async body => { const r = await fetch("https://chromeuxreport.googleapis.com/v1/records:queryRecord", { method: "POST", headers: { "content-type": "application/json", "x-goog-api-key": process.env.CRUX_API_KEY }, body: JSON.stringify({ ...body, formFactor: "PHONE" }) }); return { status: r.status, json: await r.json().catch(() => ({})) }; };
  let r = await ask({ url }), scope = "this page";
  if (r.status === 404) { r = await ask({ origin: new URL(url).origin }); scope = "the whole site"; }
  if (r.status === 404) return { note: "too few visits for the Chrome UX Report" };
  if (r.status !== 200) return { note: `Chrome UX Report answered ${r.status}: ${r.json.error?.message ?? ""}`.slice(0, 160) };
  return { scope, metrics: readField(r.json) };
}

function observe() {
  const v = window.__vitals = { lcp: 0, lcpWhat: "", cls: 0, worst: null, long: 0, taps: new Map() };
  const watch = (type, use, extra = {}) => { try { new PerformanceObserver(list => list.getEntries().forEach(use)).observe({ type, buffered: true, ...extra }); } catch {} };
  const name = el => el ? `<${el.tagName.toLowerCase()}> "${(el.textContent || el.getAttribute("aria-label") || el.getAttribute("src") || "").replace(/\s+/g, " ").trim().slice(0, 30)}"` : "";
  watch("largest-contentful-paint", e => { v.lcp = e.startTime; v.lcpWhat = name(e.element); });
  // CLS is the worst burst: shifts under 1s apart, 5s at most.
  let burst = 0, start = 0, last = 0;
  watch("layout-shift", e => {
    // Chromium also sets this flag in the first half second, where fonts and images
    // land. Nobody has touched the page before our own taps, so count those shifts.
    if (e.hadRecentInput && v.tapping) return;
    if (burst && e.startTime - last < 1000 && e.startTime - start < 5000) burst += e.value; else { burst = e.value; start = e.startTime; }
    last = e.startTime;
    if (burst > v.cls) { v.cls = burst; v.worst = name(e.sources?.[0]?.node?.nodeType === 1 ? e.sources[0].node : e.sources?.[0]?.node?.parentElement); }
  });
  watch("longtask", e => { v.long += Math.max(0, e.duration - 50); });
  watch("event", e => { if (e.interactionId) { const old = v.taps.get(e.interactionId); if (!old || e.duration > old.ms) v.taps.set(e.interactionId, { ms: e.duration, what: name(e.target) || old?.what }); } }, { durationThreshold: 16 });
}

async function main() {
  const args = parseArgs(process.argv.slice(2), ["json", "field"]);
  if (!args._[0]) { console.error("Usage: node vitals-audit.mjs <file.html|url> [--field] [--json]"); process.exit(2); }
  const promise = Object.fromEntries((args.budget ?? "").split(",").filter(Boolean).map(p => p.split("=")).map(([k, v]) => [k.trim(), +v * KB]));
  if (Object.entries(promise).some(([k, v]) => !["page", "script", "font", "image"].includes(k) || !(v >= 0))) { console.error("--budget page=600,script=80,font=60,image=300 (KB)"); process.exit(2); }
  const url = await toUrl(args._[0]), issues = [], add = (level, id, detail) => issues.push({ level, id, detail });
  const browser = await requirePlaywright().launch();
  let lab, stats;
  try {
    const page = await browser.newPage(MOBILE), cdp = await page.context().newCDPSession(page), requests = [];
    await cdp.send("Network.enable");
    // Lighthouse's slow 4G and a mid-range phone.
    await cdp.send("Network.emulateNetworkConditions", { offline: false, latency: 150, downloadThroughput: 1.6 * 1024 * 1024 / 8, uploadThroughput: 750 * 1024 / 8 });
    await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
    await page.addInitScript(observe);
    page.on("requestfinished", r => requests.push((async () => {
      const [sizes, response] = await Promise.all([r.sizes().catch(() => null), r.response().catch(() => null)]);
      return { url: r.url(), kind: r.resourceType(), type: response?.headers()["content-type"] ?? "", bytes: sizes?.responseBodySize || (await response?.body().catch(() => null))?.length || 0 };
    })()));
    await open(page, url);
    await page.waitForTimeout(500);
    const lcp = await page.evaluate(() => ({ ms: window.__vitals.lcp, what: window.__vitals.lcpWhat }));
    await walk(page);

    // Taps must not send anything or leave the page.
    await page.route("**/*", route => route.request().isNavigationRequest() || route.request().method() !== "GET" ? route.abort() : route.continue());
    await page.evaluate(() => { window.__vitals.tapping = true; addEventListener("click", e => { if (e.target.closest?.("a[href]")) e.preventDefault(); }, true); addEventListener("submit", e => e.preventDefault(), true); });
    const targets = await page.evaluate(() => {
      const seen = new Set(), out = [];
      for (const el of document.querySelectorAll("button, summary, input[type=checkbox], input[type=radio], [role=button], [role=tab], label:has(input)")) {
        const r = el.getBoundingClientRect(), kind = `${el.tagName}.${el.className}`;
        if (r.width < 8 || r.height < 8 || el.disabled || !el.checkVisibility?.({ visibilityProperty: true }) || seen.has(kind)) continue;
        seen.add(kind); el.dataset.axiomTap = out.length; out.push(out.length);
        if (out.length === 10) break;
      }
      return out;
    });
    let tapped = 0;
    for (const i of targets) {
      const ok = await page.locator(`[data-axiom-tap="${i}"]`).tap({ timeout: 1200 }).then(() => true, () => false);
      if (ok) tapped++;
      await page.waitForTimeout(250);
      await page.keyboard.press("Escape");
    }
    await page.waitForTimeout(300);
    const v = await page.evaluate(() => { const taps = [...window.__vitals.taps.values()].sort((a, b) => b.ms - a.ms); return { cls: window.__vitals.cls, worst: window.__vitals.worst, long: window.__vitals.long, slowest: taps[Math.floor(taps.length / 50)] ?? null }; });
    lab = { LCP: lcp.ms || null, INP: v.slowest?.ms ?? (tapped ? 16 : null), CLS: v.cls };
    issues.push(...judge("lab", lab));
    for (const i of issues) i.detail += { "lab-lcp": `; it is ${lcp.what}`, "lab-inp": `; slowest was ${v.slowest?.what}`, "lab-cls": `; moved: ${v.worst}` }[i.id] ?? "";
    if (v.long > 600) add("warn", "main-thread-busy", `${Math.round(v.long)}ms of blocking script; split or drop it`);

    const loaded = await Promise.all(requests), sum = list => list.reduce((n, r) => n + r.bytes, 0), of = kind => loaded.filter(r => r.kind === kind);
    const total = sum(loaded), home = new URL(url).host;
    for (const [kind, limit] of Object.entries(promise)) { const used = kind === "page" ? total : sum(of(kind)); if (used > limit) add("fail", `${kind}-budget`, `${kb(used)}, promised ${kb(limit)}`); }
    if (!promise.page && total > BUDGET.page[0]) add(total > BUDGET.page[1] ? "fail" : "warn", "page-weight", `${kb(total)}, budget ${kb(BUDGET.page[0])}`);
    for (const kind of ["script", "font", "image"]) if (promise[kind] === undefined && sum(of(kind)) > BUDGET[kind]) add("warn", `${kind}-weight`, `${kb(sum(of(kind)))} in ${of(kind).length} files, budget ${kb(BUDGET[kind])}`);
    const old = of("image").filter(r => /png|jpe?g|gif/.test(r.type || r.url) && r.bytes > 100 * KB);
    if (old.length) add("warn", "image-format", `${old.length} image(s) over 100KB as PNG/JPEG; use AVIF or WebP`);
    const hosts = [...new Set(loaded.filter(r => /^https?:/.test(r.url)).map(r => new URL(r.url).host))].filter(h => h !== home);
    if (hosts.length > BUDGET.thirdParties) add("warn", "third-parties", `${hosts.length} other hosts: ${hosts.slice(0, 4).join(", ")}`);
    stats = { bytes: total, grams: grams(total), script: sum(of("script")), font: sum(of("font")), image: sum(of("image")), requests: loaded.length, hosts: hosts.length, tapped };
  } finally { await browser.close(); }

  let real = null;
  if (args.field) {
    real = !/^https:/.test(url) ? { note: "only a public https page has field data" } : !process.env.CRUX_API_KEY ? { note: "set CRUX_API_KEY to read the Chrome UX Report" } : await field(url).catch(e => ({ note: `Chrome UX Report not reachable: ${e.message}` }));
    if (real.metrics) {
      issues.push(...judge("field", real.metrics));
      for (const m of Object.keys(LIMITS)) if (lab[m] <= LIMITS[m][0] && real.metrics[m] > LIMITS[m][0]) add("warn", "lab-field-gap", `${m} is good here but not for visitors; believe the visitors`);
    }
  }
  const failed = issues.filter(i => i.level === "fail").length;
  if (args.json) console.log(JSON.stringify({ url, lab, field: real, stats, issues }, null, 2));
  else {
    const row = m => Object.keys(LIMITS).map(k => `${k} ${say(k, m[k])}`).join(" | ");
    console.log(`Vitals Audit: ${failed ? "FAIL" : "PASS"}  (${failed} failures, ${issues.length - failed} warnings)`);
    console.log(`  lab    ${row(lab)}  (slow 4G, 4x slower CPU, ${stats.tapped} taps)`);
    console.log(`  field  ${real?.metrics ? `${row(real.metrics)}  (75th percentile, phones, ${real.scope})` : real?.note ?? "not asked (--field)"}`);
    console.log(`  weight ${kb(stats.bytes)}: ${kb(stats.script)} script, ${kb(stats.font)} fonts, ${kb(stats.image)} images, ${stats.requests} requests, ${stats.hosts} other hosts; about ${stats.grams.toFixed(stats.grams < 0.1 ? 3 : 2)} g CO2e a first visit (estimate)`);
    for (const i of issues.sort((a, b) => a.level.localeCompare(b.level))) console.log(`  ${i.level.toUpperCase()}  ${i.id}: ${i.detail}`);
  }
  process.exitCode = failed ? 1 : 0;
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await main();
