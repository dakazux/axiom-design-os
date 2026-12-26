#!/usr/bin/env node
// AXIOM Rehearsal: the same task, done under six different conditions.
//
//   node rehearse.mjs task.json <page> [more variants...] [--only thumb,keyboard] [--json]
//
// task.json: { "goal": "book a repair", "steps": [
//   (optional "clock": "2026-03-10T10:00:00+03:00", "timezone": "Europe/Istanbul")
//   { "tap": "Fişe ekle" }, { "fill": { "Adın": "Deneme" } }, { "see": "Yerin ayrıldı" } ] }
//
// These are conditions, not people. They find dead ends and count effort; they say
// nothing about taste, trust or boredom. Outside localhost anything but reading is
// blocked, so no real order is ever sent.
// Exit: 0 every condition finished | 1 one did not | 2 usage
import { existsSync, readFileSync } from "node:fs";
import { requirePlaywright, toUrl, parseArgs, open, MOBILE, DESKTOP } from "./browser.mjs";

const VISITORS = {
  thumb: { about: "one thumb, 390px", page: MOBILE },
  hurried: { about: "bad signal, old phone, short patience", page: MOBILE, slow: true, patience: 4000 },
  small: { about: "320px, which is also 400% zoom", page: { ...MOBILE, viewport: { width: 320, height: 568 } } },
  keyboard: { about: "Tab, Enter and Space only", page: DESKTOP, keys: true },
  reader: { about: "finds things by role and name only", page: MOBILE, strict: true },
  calm: { about: "reduced motion, dark, strong contrast", page: { ...MOBILE, reducedMotion: "reduce", colorScheme: "dark", contrast: "more" } }
};
const args = parseArgs(process.argv.slice(2), ["json"]), [taskFile, ...targets] = args._;
if (!taskFile || !targets.length || !existsSync(taskFile)) { console.error("Usage: node rehearse.mjs task.json <page> [variants...] [--only thumb,keyboard]"); process.exit(2); }
const task = JSON.parse(readFileSync(taskFile, "utf8")), chosen = args.only ? args.only.split(",") : Object.keys(VISITORS);
if (!Array.isArray(task.steps) || task.steps.some(s => !s.tap && !s.fill && !s.see) || chosen.some(v => !VISITORS[v])) { console.error(`Steps are { tap }, { fill } or { see }; conditions are ${Object.keys(VISITORS).join(", ")}`); process.exit(2); }

const ROLES = ["button", "link", "checkbox", "radio", "tab", "switch", "menuitem", "option"];
async function visible(list) { for (let i = 0, n = Math.min(await list.count(), 12); i < n; i++) { const one = list.nth(i); if (await one.isVisible()) return one; } return null; }
async function findTap(page, name) {
  for (const exact of [true, false]) for (const role of ROLES) { const hit = await visible(page.getByRole(role, { name, exact })); if (hit) return { hit, named: true }; }
  const label = await visible(page.locator("label", { hasText: name }));
  if (label) return { hit: label, named: true };
  const text = await visible(page.getByText(name));
  return text ? { hit: text, named: false } : null;
}
async function until(find, patience) { const end = Date.now() + patience; for (;;) { const r = await find(); if (r || Date.now() > end) return r; await new Promise(done => setTimeout(done, 100)); } }

async function visit(browser, url, who) {
  const { page: device, slow, patience = 6000, keys, strict } = VISITORS[who];
  const context = await browser.newContext({ ...device, timezoneId: task.timezone }), page = await context.newPage(), effort = { taps: 0, tabs: 0, typed: 0, screens: 0 }, notes = [];
  // A fixed clock keeps "today" and opening hours the same on every run.
  if (task.clock) await page.clock.setFixedTime(new Date(task.clock));
  const errors = []; page.on("pageerror", e => errors.push(e.message));
  if (!/^http:\/\/(127\.0\.0\.1|localhost)[:/]/.test(url)) await page.route("**/*", route => ["GET", "HEAD"].includes(route.request().method()) ? route.continue() : (notes.push(`blocked ${route.request().method()} ${new URL(route.request().url()).pathname}`), route.abort()));
  if (slow) { const cdp = await context.newCDPSession(page); await cdp.send("Network.enable"); await cdp.send("Network.emulateNetworkConditions", { offline: false, latency: 400, downloadThroughput: 50 * 1024, uploadThroughput: 50 * 1024 }); await cdp.send("Emulation.setCPUThrottlingRate", { rate: 6 }); }
  const began = Date.now();
  let stuck = null;
  const reach = async target => { // how far away is it, in screens or in Tab presses?
    if (!keys) { const y = await target.evaluate(el => { const r = el.getBoundingClientRect(); return r.top < 0 ? r.top : r.bottom > innerHeight ? r.bottom - innerHeight : 0; }); effort.screens += Math.abs(y) / device.viewport.height; return true; }
    for (let i = 0; i < 90; i++) {
      if (await target.evaluate(el => { const a = document.activeElement; return a && a !== document.body && (el === a || el.contains(a) || a.labels?.[0] === el || [...(a.labels ?? [])].some(l => l.contains(el))); })) return true;
      // A radio group is one Tab stop; the arrows move inside it.
      const sibling = await target.evaluate(el => { const a = document.activeElement, r = el.matches("input") ? el : el.querySelector("input"); return !!r && r.type === "radio" && a?.type === "radio" && a.name === r.name && a.form === r.form; });
      await page.keyboard.press(sibling ? "ArrowRight" : "Tab"); effort.tabs++;
    }
    return false;
  };
  try {
    await open(page, url);
    for (const [i, step] of task.steps.entries()) {
      const at = `step ${i + 1}`;
      if (step.tap) {
        const found = await until(() => findTap(page, step.tap), patience);
        if (!found) { stuck = `${at}: "${step.tap}" is not there`; break; }
        if (!found.named) { if (strict || keys) { stuck = `${at}: "${step.tap}" is only text, not a control`; break; } notes.push(`"${step.tap}" is not a real control`); }
        if (!await reach(found.hit)) { stuck = `${at}: Tab never reaches "${step.tap}"`; break; }
        if (keys) await page.keyboard.press(await page.evaluate(() => /checkbox|radio/.test(document.activeElement.type) ? "Space" : "Enter"));
        else { const ok = await found.hit.tap({ timeout: patience }).then(() => null, e => e.message.match(/<[^>]+>[^\n]*intercepts/)?.[0] ?? "does not react"); if (ok) { stuck = `${at}: "${step.tap}" ${ok}`; break; } effort.taps++; }
        await page.waitForTimeout(150);
      } else if (step.fill) {
        for (const [label, value] of Object.entries(step.fill)) {
          const field = await until(() => visible(page.getByLabel(label)), patience);
          if (!field) { stuck = `${at}: no field labelled "${label}"`; break; }
          if (!await reach(field)) { stuck = `${at}: Tab never reaches "${label}"`; break; }
          if (!keys) { await field.tap({ timeout: patience }); effort.taps++; }
          await page.keyboard.type(value); effort.typed += value.length;
          if ((await field.inputValue().catch(() => value)).length < 1) { stuck = `${at}: "${label}" stays empty`; break; }
        }
        if (stuck) break;
      } else {
        const seen = await until(() => visible(page.getByText(step.see)), patience);
        if (!seen) { stuck = `${at}: "${step.see}" never appears`; break; }
        const inView = await seen.evaluate(el => { const r = el.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight; });
        if (!inView) notes.push(`"${step.see}" appears off screen`);
      }
    }
  } catch (e) { stuck = e.message.split("\n")[0].slice(0, 120); }
  if (errors.length) notes.push(`script error: ${errors[0].slice(0, 80)}`);
  await context.close();
  return { who, done: !stuck, stuck, seconds: (Date.now() - began) / 1000, ...effort, screens: Math.round(effort.screens * 10) / 10, notes: [...new Set(notes)] };
}

const browser = await requirePlaywright().launch(), results = [];
try {
  // Slow visitors run alone, so the others do not steal their processor.
  for (const target of targets) { const url = await toUrl(target), quick = chosen.filter(v => !VISITORS[v].slow), slow = chosen.filter(v => VISITORS[v].slow); const all = await Promise.all(quick.map(v => visit(browser, url, v))); for (const v of slow) all.push(await visit(browser, url, v)); results.push({ target, visits: all }); }
} finally { await browser.close(); }

if (args.json) console.log(JSON.stringify({ goal: task.goal, results }, null, 2));
else {
  console.log(`Rehearsal: "${task.goal ?? "task"}", ${chosen.length} conditions, not real visitors`);
  for (const { target, visits } of results) {
    console.log(`\n${target}: ${visits.filter(v => v.done).length} of ${visits.length} finished`);
    for (const v of visits) console.log(`  ${v.done ? "done " : "STUCK"} ${v.who.padEnd(9)} ${`${v.seconds.toFixed(1)}s`.padStart(6)}  ${v.who === "keyboard" ? `${v.tabs} key presses to get there` : `${v.taps} taps, ${v.screens} screens scrolled`}${v.stuck ? `  ${v.stuck}` : ""}${v.notes.length ? `  (${v.notes.join("; ")})` : ""}`);
  }
  if (results.length > 1) { console.log("\nLeast effort per condition"); for (const who of chosen) { const row = results.map(r => ({ t: r.target, v: r.visits.find(v => v.who === who) })).filter(r => r.v.done).map(r => ({ t: r.t, n: who === "keyboard" ? r.v.tabs : r.v.taps + r.v.screens })).sort((a, b) => a.n - b.n); console.log(`  ${who.padEnd(9)} ${!row.length ? "nobody finished" : row.length > 1 && row[1].n - row[0].n < 1 ? "no real difference" : `${row[0].t} (${row.map(r => Math.round(r.n * 10) / 10).join(" against ")})`}`); } }
}
process.exitCode = results.every(r => r.visits.every(v => v.done)) ? 0 : 1;
