#!/usr/bin/env node
// AXIOM Access Audit: walks the page by keyboard, then stretches and reads it.
// Can write a draft conformance report for WCAG 2.2 A and AA.
//
//   node access-audit.mjs <file.html|url> [--json]
//   node access-audit.mjs <target> --report acr.md [--review review.json]
//
// If the project has `axe-core` (npm i -D axe-core) its WCAG rules run as well.
// Exit: 0 clean (warnings allowed) | 1 failures | 2 usage
import { execFile } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { requirePlaywright, toUrl, parseArgs, open, walk, DESKTOP } from "./browser.mjs";

const args = parseArgs(process.argv.slice(2), ["json"]);
if (!args._[0]) { console.error("Usage: node access-audit.mjs <file.html|url> [--json] [--report acr.md [--review review.json]]"); process.exit(2); }
const url = await toUrl(args._[0]), issues = [];
const add = (level, id, wcag, detail) => { if (!issues.some(i => i.id === id)) issues.push({ level, id, wcag, detail: String(detail).replace(/\s+/g, " ").slice(0, 220) }); };

function structure() {
  const out = [], text = el => (el.textContent ?? "").replace(/\s+/g, " ").trim(), shown = el => el.checkVisibility?.({ visibilityProperty: true }) && !el.closest("[aria-hidden=true], [inert]");
  const tag = el => `<${el.tagName.toLowerCase()}${el.id ? ` id=${el.id}` : el.className && typeof el.className === "string" ? ` class=${el.className.split(" ")[0]}` : ""}>`;
  const named = el => text(el) || el.getAttribute("aria-label") || el.title || (el.getAttribute("aria-labelledby") ?? "").split(/\s+/).some(id => id && text(document.getElementById(id) ?? document.createElement("i"))) || [...el.querySelectorAll("img[alt], [aria-label], svg title")].some(n => n.getAttribute("alt") || n.getAttribute("aria-label") || text(n));
  const mute = [...document.querySelectorAll("a[href], button, summary, [role=button], [role=link], [role=tab]")].filter(el => shown(el) && !named(el));
  if (mute.length) out.push(["fail", "control-without-name", "4.1.2", `${mute.length}x, e.g. ${tag(mute[0])}`]);
  const alt = [...document.images].filter(i => shown(i) && !i.hasAttribute("alt") && !/presentation|none/.test(i.getAttribute("role") ?? ""));
  if (alt.length) out.push(["fail", "image-without-alt", "1.1.1", `${alt.length}x, e.g. ${alt[0].getAttribute("src")?.slice(0, 60)}`]);
  if (!document.title.trim()) out.push(["fail", "no-title", "2.4.2", "<title> is empty"]);
  const heads = [...document.querySelectorAll("h1, h2, h3, h4, h5, h6")].filter(shown).map(h => +h.tagName[1]);
  if (!heads.includes(1)) out.push(["warn", "no-h1", "1.3.1", "nothing says what the page is"]);
  const jump = heads.findIndex((n, i) => i && n > heads[i - 1] + 1);
  if (jump > 0) out.push(["warn", "heading-skips", "1.3.1", `h${heads[jump - 1]} is followed by h${heads[jump]}`]);
  if (!document.querySelector("main, [role=main]")) out.push(["warn", "no-main", "2.4.1", "without <main> there is nothing to jump to"]);
  const ids = [...document.querySelectorAll("[id]")].map(e => e.id), refs = [...document.querySelectorAll("[aria-labelledby], [aria-describedby], [aria-controls], label[for]")].flatMap(e => ["aria-labelledby", "aria-describedby", "for"].flatMap(a => (e.getAttribute(a) ?? "").split(/\s+/).filter(Boolean))).filter(id => !ids.includes(id));
  if (refs.length) out.push(["fail", "broken-reference", "1.3.1", `points to missing id: ${[...new Set(refs)].slice(0, 3).join(", ")}`]);
  const fake = [...document.querySelectorAll("div[onclick], span[onclick], [role=button], [role=link], [role=tab], [role=switch]")].filter(el => shown(el) && !/^(A|BUTTON|INPUT|SUMMARY)$/.test(el.tagName) && el.tabIndex < 0 && !el.closest("[role=tablist], [role=radiogroup], [role=listbox], [role=menu]"));
  if (fake.length) out.push(["fail", "mouse-only", "2.1.1", `${fake.length}x, e.g. ${tag(fake[0])} cannot be reached by keyboard`]);
  const drag = [...document.querySelectorAll("*")].filter(el => shown(el) && (el.draggable && !/^(A|IMG)$/.test(el.tagName) || /^(none|pan-y|pan-x)$/.test(getComputedStyle(el).touchAction)) && !el.matches("input, button, dialog, [role=slider]") && !el.querySelector("button, input, [role=slider]") && !el.closest("button, input, dialog, [role=slider]"));
  if (drag.length) out.push(["warn", "drag-only", "2.5.7", `${tag(drag[0])} takes drags; there must be a tap or button that does the same`]);
  const media = [...document.querySelectorAll("video[autoplay], audio[autoplay]")].filter(m => !m.muted || (m.tagName === "VIDEO" && !m.controls && !m.loop && m.duration > 5));
  if (media.length) out.push(["warn", "autoplay", "1.4.2", `${tag(media[0])} starts by itself; offer pause`]);
  return out;
}

/** Tab from the top: is focus seen, is it covered, does it get stuck? */
async function keyboard(page) {
  await page.evaluate(() => { scrollTo(0, 0); document.activeElement?.blur?.(); });
  const look = () => {
    const el = document.activeElement;
    if (!el || el === document.body || el === document.documentElement) return null;
    window.__ids ??= new WeakMap(); if (!window.__ids.has(el)) window.__ids.set(el, window.__next = (window.__next ?? 0) + 1);
    const paint = n => { const s = getComputedStyle(n); return [s.outlineStyle === "none" || !parseFloat(s.outlineWidth) ? "" : s.outline, s.boxShadow, s.borderColor, s.backgroundColor, s.color, s.textDecorationLine, s.transform].join("|"); };
    const box = el.matches("input[type=checkbox], input[type=radio]") && el.labels?.[0] ? el.labels[0] : el, set = [el, box, el.parentElement, ...box.querySelectorAll("*")].slice(0, 12);
    const on = set.map(paint).join(); 
    const r = box.getBoundingClientRect();
    const points = [[0.5, 0.5], [0.1, 0.2], [0.9, 0.2], [0.1, 0.8], [0.9, 0.8]].map(([x, y]) => [r.left + r.width * x, r.top + r.height * y]);
    const covered = points.filter(([x, y]) => { if (x < 0 || y < 0 || x > innerWidth || y > innerHeight) return true; const top = document.elementFromPoint(x, y); if (!top || box.contains(top) || top.contains(box)) return false; for (let n = top; n && n !== document.body; n = n.parentElement) if (/fixed|sticky/.test(getComputedStyle(n).position) && !n.contains(box)) return true; return false; }).length;
    const label = `"${(el.getAttribute("aria-label") || box.textContent || el.name || el.tagName).replace(/\s+/g, " ").trim().slice(0, 28)}"`;
    const id = window.__ids.get(el);
    el.blur(); const off = set.map(paint).join(); el.focus({ preventScroll: true, focusVisible: true });
    return { id, label, seen: on !== off, covered, tiny: r.width < 2 || r.height < 2 };
  };
  const stops = [];
  for (let i = 0; i < 80; i++) {
    await page.keyboard.press("Tab");
    // Smooth scrolling has to finish before "covered" means anything.
    await page.evaluate(() => new Promise(done => { let y = scrollY, still = 0, n = 0; const tick = () => { still = scrollY === y ? still + 1 : 0; y = scrollY; still > 3 || n++ > 90 ? done() : requestAnimationFrame(tick); }; tick(); }));
    const stop = await page.evaluate(look);
    if (!stop) break;
    if (stops.length && stops[0].id === stop.id) break;
    if (stops.slice(-3).filter(s => s.id === stop.id).length === 3 || (stops.length > 8 && new Set([...stops.slice(-8), stop].map(s => s.id)).size <= 2)) { add("fail", "keyboard-trap", "2.1.2", `Tab does not get past ${stop.label}`); break; }
    stops.push(stop);
  }
  const blind = stops.filter(s => !s.seen && !s.tiny), hidden = stops.filter(s => s.covered === 5 && !s.tiny), part = stops.filter(s => s.covered > 1 && s.covered < 5 && !s.tiny);
  if (blind.length) add("fail", "focus-not-visible", "2.4.7", `${blind.length} of ${stops.length} stops, e.g. ${blind[0].label}`);
  if (hidden.length) add("fail", "focus-obscured", "2.4.11", `${hidden[0].label} is fully covered when focused; use scroll-padding`);
  if (part.length) add("warn", "focus-half-covered", "2.4.11", `${part[0].label} is partly covered when focused`);
  return stops.length;
}

const browser = await requirePlaywright().launch();
let stops = 0, axe = null;
try {
  const page = await browser.newPage(DESKTOP);
  await open(page, url); await walk(page);
  for (const i of await page.evaluate(structure)) add(...i);
  stops = await keyboard(page);
  try { axe = createRequire(join(process.cwd(), "noop.js")).resolve("axe-core/axe.min.js"); } catch {}
  if (axe) {
    await page.evaluate(readFileSync(axe, "utf8"));
    const found = await page.evaluate(() => window.axe.run(document, { runOnly: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"] }));
    for (const v of found.violations) add(/serious|critical/.test(v.impact) ? "fail" : "warn", `axe-${v.id}`, v.tags.filter(t => /^wcag\d{3,4}$/.test(t)).map(t => t.slice(4).replace(/^(\d)(\d)(\d+)$/, "$1.$2.$3")).join(" ") || "4.1.2", `${v.nodes.length}x ${v.help}, e.g. ${v.nodes[0].target.join(" ")}`);
  }
  // WCAG 1.4.12: visitors may widen spacing, and nothing may be lost.
  const phone = await browser.newPage({ viewport: { width: 390, height: 844 } });
  await open(phone, url);
  const cut = () => [...document.querySelectorAll("p, li, a, button, label, h1, h2, h3, td, span")].filter(el => { const s = getComputedStyle(el); return el.clientWidth > 1 && el.clientHeight > 1 && /hidden|clip/.test(s.overflowX + s.overflowY) && (el.scrollHeight > el.clientHeight + 3 || el.scrollWidth > el.clientWidth + 3) && el.textContent.trim(); }).map(el => el.textContent.trim().slice(0, 28));
  const before = await phone.evaluate(cut);
  await phone.addStyleTag({ content: "*{line-height:1.5!important;letter-spacing:.12em!important;word-spacing:.16em!important}p{margin-bottom:2em!important}" });
  const after = (await phone.evaluate(cut)).filter(t => !before.includes(t));
  if (after.length) add("fail", "spacing-cuts-text", "1.4.12", `${after.length}x with wider text spacing, e.g. "${after[0]}"`);
} finally { await browser.close(); }

// Level A and AA of WCAG 2.2, without 4.1.1, which 2.2 removed.
const SC = `1.1.1 A Non-text Content|1.2.1 A Audio-only and Video-only (Prerecorded)|1.2.2 A Captions (Prerecorded)|1.2.3 A Audio Description or Media Alternative (Prerecorded)|1.2.4 AA Captions (Live)|1.2.5 AA Audio Description (Prerecorded)|1.3.1 A Info and Relationships|1.3.2 A Meaningful Sequence|1.3.3 A Sensory Characteristics|1.3.4 AA Orientation|1.3.5 AA Identify Input Purpose|1.4.1 A Use of Color|1.4.2 A Audio Control|1.4.3 AA Contrast (Minimum)|1.4.4 AA Resize Text|1.4.5 AA Images of Text|1.4.10 AA Reflow|1.4.11 AA Non-text Contrast|1.4.12 AA Text Spacing|1.4.13 AA Content on Hover or Focus|2.1.1 A Keyboard|2.1.2 A No Keyboard Trap|2.1.4 A Character Key Shortcuts|2.2.1 A Timing Adjustable|2.2.2 A Pause, Stop, Hide|2.3.1 A Three Flashes or Below Threshold|2.4.1 A Bypass Blocks|2.4.2 A Page Titled|2.4.3 A Focus Order|2.4.4 A Link Purpose (In Context)|2.4.5 AA Multiple Ways|2.4.6 AA Headings and Labels|2.4.7 AA Focus Visible|2.4.11 AA Focus Not Obscured (Minimum)|2.5.1 A Pointer Gestures|2.5.2 A Pointer Cancellation|2.5.3 A Label in Name|2.5.4 A Motion Actuation|2.5.7 AA Dragging Movements|2.5.8 AA Target Size (Minimum)|3.1.1 A Language of Page|3.1.2 AA Language of Parts|3.2.1 A On Focus|3.2.2 A On Input|3.2.3 AA Consistent Navigation|3.2.4 AA Consistent Identification|3.2.6 A Consistent Help|3.3.1 A Error Identification|3.3.2 A Labels or Instructions|3.3.3 AA Error Suggestion|3.3.4 AA Error Prevention (Legal, Financial, Data)|3.3.7 A Redundant Entry|3.3.8 AA Accessible Authentication (Minimum)|4.1.2 A Name, Role, Value|4.1.3 AA Status Messages`.split("|").map(l => { const [, id, level, name] = l.match(/^(\S+) (A+) (.+)$/); return { id, level, name }; });
const FROM_MOBILE = { "zoom-blocked": "1.4.4", "target-under-24px": "2.5.8", contrast: "1.4.3", "field-without-label": "3.3.2", "horizontal-overflow": "1.4.10", "landscape-overflow": "1.3.4" };
const FROM_CRAFT = { "lang-missing": "3.1.1" };

if (args.report) {
  const ask = script => new Promise(done => execFile(process.execPath, [fileURLToPath(new URL(script, import.meta.url)), args._[0], "--json"], { maxBuffer: 1e8 }, (e, out) => { try { done(JSON.parse(out).issues); } catch { done(null); } }));
  const [mobile, craft] = await Promise.all([ask("mobile-audit.mjs"), ask("craft-audit.mjs")]);
  const all = [...issues, ...(mobile ?? []).filter(i => FROM_MOBILE[i.id]).map(i => ({ ...i, wcag: FROM_MOBILE[i.id] })), ...(craft ?? []).filter(i => FROM_CRAFT[i.id]).map(i => ({ ...i, wcag: FROM_CRAFT[i.id] }))];
  const tested = new Set(["1.1.1", "1.3.1", "1.4.12", "2.1.1", "2.1.2", "2.4.1", "2.4.2", "2.4.7", "2.4.11", "2.5.7", "4.1.2", ...mobile ? Object.values(FROM_MOBILE) : [], ...craft ? Object.values(FROM_CRAFT) : []]);
  const review = args.review ? JSON.parse(readFileSync(args.review, "utf8")) : {}, RESULTS = ["Supports", "Partially Supports", "Does Not Support", "Not Applicable"];
  for (const [id, r] of Object.entries(review)) if (!SC.some(s => s.id === id) || !RESULTS.includes(r.result) || !r.note || !r.by) { console.error(`${args.review}: ${id} needs a WCAG 2.2 A/AA number, "result" (${RESULTS.join(", ")}), "note" and "by"`); process.exit(2); }
  const cell = t => String(t).replace(/[|\n]/g, " ").replace(/</g, "&lt;");
  const clash = [], rows = SC.map(s => {
    const hits = all.filter(i => i.level === "fail" && i.wcag.split(" ").includes(s.id)), warn = all.filter(i => i.level !== "fail" && i.wcag.split(" ").includes(s.id)), r = review[s.id];
    if (r?.result === "Supports" && hits.length) clash.push(s.id);
    const evidence = [...hits.map(h => `Found: ${h.detail}`), ...warn.map(h => `Check: ${h.detail}`), ...!hits.length && !warn.length ? [tested.has(s.id) ? "Automated check found no failure; that is not proof" : "No automated check"] : [], ...r ? [`${r.by}: ${r.note}`] : []];
    return `| ${s.id} ${s.name} | ${s.level} | ${r && !(r.result === "Supports" && hits.length) ? r.result : hits.length ? "**Failure found**" : "To be reviewed"} | ${cell(evidence.join(". "))} |`;
  });
  const open_ = SC.filter(s => !review[s.id] || clash.includes(s.id)).length;
  writeFileSync(args.report, `# Accessibility conformance report${open_ ? " (draft)" : ""}\n\nStandard: WCAG 2.2, levels A and AA (${SC.length} criteria)\nPage: ${/^http:\/\/127\./.test(url) ? args._[0] : url}\nDate: ${new Date().toISOString().slice(0, 10)}\nMethod: AXIOM access, mobile and craft audits${axe ? ", axe-core" : ""}; ${Object.keys(review).length} criteria reviewed by a person\n\n${open_ ? `**${open_} criteria still need a person.** Software cannot confirm conformance, so this\nfile never says "Supports" on its own. Do not hand it to a buyer as it is.\n\n` : ""}| Criterion | Level | Result | Evidence |\n|---|---|---|---|\n${rows.join("\n")}\n`);
  if (clash.length) add("fail", "review-contradicted", "", `${args.review} says Supports for ${clash.join(", ")}, but a failure was measured`);
  console.log(`${args.report}: ${SC.length} criteria, ${rows.filter(r => r.includes("Failure found")).length} with failures, ${open_} waiting for a person`);
}
const failed = issues.filter(i => i.level === "fail").length;
if (args.json) console.log(JSON.stringify({ url, stops, axe: !!axe, issues }, null, 2));
else {
  console.log(`Access Audit: ${failed ? "FAIL" : "PASS"}  (${failed} failures, ${issues.length - failed} warnings)\n  ${stops} keyboard stops walked${axe ? ", axe-core included" : "; add axe-core to the project for its rules too"}`);
  for (const i of issues.sort((a, b) => a.level.localeCompare(b.level))) console.log(`  ${i.level.toUpperCase()}  ${i.id}${i.wcag ? ` (${i.wcag})` : ""}: ${i.detail}`);
}
process.exitCode = failed ? 1 : 0;
