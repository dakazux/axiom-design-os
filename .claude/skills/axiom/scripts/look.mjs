#!/usr/bin/env node
// AXIOM Look: use a page with a finger and get every step on one picture.
//
//   node look.mjs <file.html|url>                              what is there to touch
//   node look.mjs <target> --do "tap Reserve; fill Your name = Ada; swipe up 500; shot"
//     [--size 390x664] [--desktop] [--out .axiom/look.png | none]
//
//   tap, hold <name | css=#id | 120,300>
//   double <name> [after 400]                         the second tap lands on the same spot, 70 ms later
//   swipe up|down|left|right [px] [on <name>]         a real finger: the page scrolls if it wants to
//   swipe 40,300 > 300,320                            from one spot to another
//   scroll <px | name>                                without a finger, just to get there
//   fill <label> = <text>, key <Enter|Tab|...>, wait <ms>
//   back, reload, turn, size <320x568>, zoom <200>    larger text and nothing else, as a phone's own setting does it
//   leave                                             to another page and back, with what was filled in
//   later <30>                                        days on the clock; then reload for a new visit
//   text, copied                                      what is readable now and where the keyboard is, what was copied
//   shot [note]                                       a frame for the picture; none named, one per step
//
// Says after each step what came, what went, and where the page wanted to go. Nothing is
// sent: other sites, mail and chat are only reported.
// Exit: 0 every step done | 1 a step could not be done | 2 usage
import { mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { requirePlaywright, toUrl, parseArgs, open, findTap, visible, sheet, addRules, MOBILE, DESKTOP } from "./browser.mjs";

const args = parseArgs(process.argv.slice(2), ["desktop"]);
if (!args._[0]) { console.error('Usage: node look.mjs <file.html|url> [--do "tap Reserve; shot"] [--size 390x664] [--desktop] [--out look.png|none]'); process.exit(2); }
const VERB = /^(tap|double|hold|swipe|scroll|fill|key|wait|back|leave|later|reload|turn|size|zoom|text|copied|shot)\b\s*(.*)$/s;
const steps = (args.do ?? "").split(";").map(s => s.trim()).filter(Boolean), bad = steps.find(s => !VERB.test(s));
if (bad) { console.error(`Do not know "${bad}". Steps: tap, double, hold, swipe, scroll, fill, key, wait, back, leave, later, reload, turn, size, zoom, text, copied, shot`); process.exit(2); }
const size = text => { const [width, height] = text.split("x").map(Number); if (!(width > 0 && height > 0)) throw new Error(`"${text}" is not a size like 390x664`); return { width, height }; };
const url = await toUrl(args._[0]), home = new URL(url), out = args.out === "none" ? "" : args.out ?? join(".axiom", "look.png"), every = !steps.some(s => /^shot\b/.test(s));
if (out) try { mkdirSync(dirname(out), { recursive: true }); } catch (e) { console.error(`Cannot write ${out} (${e.code}). --out none prints the words without a picture.`); process.exit(2); }
const browser = await requirePlaywright().launch(), frames = [], notes = [];
let failed = false;

/** Every line a visitor could read, with the state of what can be switched and filled. */
const read = () => {
  const lines = new Map(), put = (text, el) => { text = text.replace(/\s+/g, " ").trim(); if (text && !lines.has(text)) lines.set(text, el.getBoundingClientRect().top >= innerHeight ? "below" : el.getBoundingClientRect().bottom <= 0 ? "above" : ""); };
  const shown = el => el.checkVisibility({ opacityProperty: true, visibilityProperty: true });
  const name = el => (el.labels?.[0]?.textContent || el.getAttribute("aria-label") || el.textContent || el.name || "").replace(/\s+/g, " ").trim().slice(0, 40);
  const speaks = el => [...el.childNodes].some(n => n.nodeType === 3 && n.data.trim());
  for (const el of document.body.querySelectorAll("*")) {
    if (el.matches("script, style, noscript, option")) continue;
    if (el.matches("input:checked, [aria-pressed=true], [aria-checked=true], [aria-selected=true]")) put(`[on: ${name(el)}]`, el);
    else if (el.matches("input:not([type=hidden], [type=checkbox], [type=radio]), textarea, select") && el.value) put(`[${name(el) || el.type}: ${el.value}]`, el);
    // A bold word inside a sentence was read with its sentence.
    if (speaks(el) && shown(el) && !(el.parentElement !== document.body && speaks(el.parentElement))) put(el.innerText ?? el.textContent, el);
  }
  return [...lines];
};
/** What a finger on this spot would touch; without a spot, where the keyboard is. */
const under = at => {
  const el = at ? document.elementFromPoint(...at)?.closest("a[href], button, input, select, textarea, summary, label, [role=button], [role=tab], [role=switch], [onclick]") : document.activeElement;
  return !el || el === document.body ? "" : `${el.tagName.toLowerCase()} "${(el.labels?.[0]?.textContent || el.getAttribute("aria-label") || el.textContent || el.name || "").replace(/\s+/g, " ").trim().slice(0, 44)}"`;
};
const covered = (el, at) => { const top = document.elementFromPoint(...at), label = el.labels?.[0]; return !!top && !el.contains(top) && !top.contains(el) && !label?.contains(top); };
const controls = () => [...document.querySelectorAll("a[href], button, input:not([type=hidden]), select, textarea, summary, [role=button], [role=tab], [role=switch]")].filter(el => (el.labels?.[0] ?? el).checkVisibility({ opacityProperty: true, visibilityProperty: true }) && !el.closest("[inert]")).map(el => { const r = (el.labels?.[0] ?? el).getBoundingClientRect(); return `${el.matches("input, select, textarea") ? el.type : el.tagName === "A" ? "link" : "button"} "${(el.labels?.[0]?.textContent || el.getAttribute("aria-label") || el.textContent || el.name || "no name").replace(/\s+/g, " ").trim().slice(0, 44)}" at ${Math.round(r.top + scrollY)}`; });

try {
  const device = { ...(args.desktop ? DESKTOP : { ...MOBILE, viewport: { width: 390, height: 664 } }), deviceScaleFactor: 1 }; if (args.size) device.viewport = size(args.size);
  const context = await browser.newContext(device), page = await context.newPage(), cdp = await context.newCDPSession(page);
  await context.grantPermissions(["clipboard-read", "clipboard-write"], { origin: home.origin }).catch(() => {});
  await cdp.send("Page.enable");
  const leaving = e => { let to; try { to = new URL(e.url); } catch { return; } if (to.origin !== home.origin || to.protocol !== home.protocol) notes.push(`wanted to open ${e.url.slice(0, 1200)}`); };
  cdp.on("Page.frameRequestedNavigation", leaving); cdp.on("Page.windowOpen", leaving);
  context.on("page", other => { if (other !== page) other.close().catch(() => {}); });
  page.on("pageerror", e => notes.push(`script error: ${e.message.slice(0, 160)}`)); page.on("dialog", d => { notes.push(`${d.type()}: ${d.message().slice(0, 120)}`); d.accept().catch(() => {}); });
  const local = /^(127\.0\.0\.1|localhost)$/.test(home.hostname);
  // A map or a player inside the page may load; the page itself stays where it is.
  const inside = q => { try { return q.frame() !== page.mainFrame(); } catch { return false; } };
  await context.route("**/*", route => {
    const q = route.request(), away = new URL(q.url()).origin !== home.origin, leaves = q.isNavigationRequest() && away && !inside(q), sends = !["GET", "HEAD"].includes(q.method()) && (away || !local);
    if (!leaves && !sends) return route.continue();
    if (!leaves) notes.push(`blocked ${q.method()} to ${new URL(q.url()).host}`);
    return route.fulfill({ status: 204 });
  });
  await open(page, url); await page.waitForTimeout(600);

  const touch = (type, x, y) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x, y }] });
  const drag = async (x1, y1, x2, y2) => {
    if (args.desktop) { await page.mouse.move(x1, y1); await page.mouse.down(); await page.mouse.move(x2, y2, { steps: 14 }); await page.mouse.up(); return; }
    await touch("touchStart", x1, y1); for (let i = 1; i <= 14; i++) { await touch("touchMove", x1 + (x2 - x1) * i / 14, y1 + (y2 - y1) * i / 14); await page.waitForTimeout(18); } await touch("touchEnd");
  };
  const spot = async name => {
    const at = name.match(/^(\d+)\s*,\s*(\d+)$/); if (at) return [+at[1], +at[2]];
    const hit = name.startsWith("css=") ? await visible(page.locator(name.slice(4))) : (await findTap(page, name))?.hit;
    if (!hit) throw new Error(`"${name}" is not there. There is: ${(await page.evaluate(controls)).slice(0, 24).map(c => c.replace(/ at \d+$/, "")).join(", ")}`);
    const middle = async () => { const b = await hit.boundingBox(); return [b.x + b.width / 2, b.y + b.height / 2]; };
    await hit.scrollIntoViewIfNeeded(); await page.waitForTimeout(80); let to = await middle();
    // A bar at the edge may lie on it. A visitor scrolls on until the thing is free.
    if (await hit.evaluate(covered, to)) { await hit.evaluate(el => el.scrollIntoView({ block: "center", behavior: "instant" })); await page.waitForTimeout(250); to = await middle(); if (await hit.evaluate(covered, to)) notes.push(`"${name}" lies under ${await page.evaluate(under, to) || "something else"}`); }
    return to;
  };
  const press = async (x, y) => args.desktop ? page.mouse.click(x, y) : page.touchscreen.tap(x, y);
  const act = {
    tap: async a => press(...await spot(a)),
    double: async a => {
      const [, name, ms] = a.match(/^(.*?)(?:\s+after\s+(\d+))?$/s), at = await spot(name), first = await page.evaluate(under, at);
      await press(...at); await page.waitForTimeout(+(ms ?? 70)); const second = await page.evaluate(under, at).catch(() => first); await press(...at);
      if (second !== first) notes.push(`the second tap hit ${second || "nothing"}`);
    },
    hold: async a => { const [x, y] = await spot(a); await touch("touchStart", x, y); await page.waitForTimeout(800); await touch("touchEnd"); },
    swipe: async a => {
      const line = a.match(/^(\d+)\s*,\s*(\d+)\s*>\s*(\d+)\s*,\s*(\d+)$/); if (line) return drag(...line.slice(1).map(Number));
      const [, way, px, on] = a.match(/^(up|down|left|right)\s*(\d+)?\s*(?:on\s+(.+))?$/) ?? []; if (!way) throw new Error('swipe takes "up 500", "left 120 on Name" or "40,300 > 300,320"');
      const { width, height } = page.viewportSize(), far = +(px ?? 300), [x, y] = on ? await spot(on) : [width / 2, height / 2], dx = { left: -1, right: 1 }[way] ?? 0, dy = { up: -1, down: 1 }[way] ?? 0, keep = (v, max) => Math.min(max - 4, Math.max(4, v));
      return drag(keep(x - (on ? 0 : dx * far / 2), width), keep(y - (on ? 0 : dy * far / 2), height), keep(x + dx * far / (on ? 1 : 2), width), keep(y + dy * far / (on ? 1 : 2), height));
    },
    scroll: async a => { if (/^-?\d+$/.test(a)) for (let left = +a; left; ) { const d = Math.sign(left) * Math.min(120, Math.abs(left)); await page.evaluate(d => scrollBy({ top: d, behavior: "instant" }), d); left -= d; await page.waitForTimeout(24); } else await spot(a); },
    fill: async a => { const [, label, text] = a.match(/^(.+?)\s*=\s?(.*)$/s) ?? []; const field = label && await visible(label.startsWith("css=") ? page.locator(label.slice(4)) : page.getByLabel(label)); if (!field) throw new Error(`no field "${label ?? a}". There is: ${(await page.evaluate(controls)).filter(c => !/^(link|button)/.test(c)).slice(0, 12).join(", ") || "no field"}`); if (await field.evaluate(el => el.matches("select"))) await field.selectOption({ label: text }); else await field.fill(text); },
    key: async a => page.keyboard.press(a), wait: async a => page.waitForTimeout(+a), back: async () => { await page.goBack({ timeout: 4000 }).catch(() => notes.push("there is nothing to go back to")); }, reload: async () => { await page.reload(); },
    // The page is built anew, as on a phone that ran out of memory, and the browser puts the fields back after the script has run.
    leave: async () => { await page.goto("about:blank"); await page.goBack(); },
    later: async a => { const day = new Date(Date.now() + (+a || 30) * 864e5); await page.clock.setSystemTime(day); notes.push(`the clock says ${day.toISOString().slice(0, 10)}`); },
    turn: async () => { const { width, height } = page.viewportSize(); await page.setViewportSize({ width: height, height: width }); }, size: async a => page.setViewportSize(size(a)), zoom: async a => addRules(page, args.desktop ? `html{font-size:${+a || 200}%!important}` : `*{-webkit-text-size-adjust:${+a || 200}%!important;text-size-adjust:${+a || 200}%!important}`),
    text: async () => { const lines = (await page.evaluate(read)).filter(([, w]) => !w).map(([t]) => t); notes.push(`on screen: ${lines.join(" | ").slice(0, 1500)}`); const at = await page.evaluate(under); if (at) notes.push(`the keyboard is on ${at}`); },
    copied: async () => notes.push(`copied: ${JSON.stringify(await page.evaluate(() => navigator.clipboard.readText()).catch(() => "nothing"))}`), shot: async () => {}
  };
  const frame = async name => { if (out && frames.length < 16) { const { width, height } = page.viewportSize(), k = Math.min(1, 800 / width); frames.push({ png: await page.screenshot(), name: `${frames.length + 1}  ${name}`, width: Math.round(width * k), height: Math.round(height * k) }); } };
  const where = w => w ? ` (${w} the screen)` : "";

  let before = await page.evaluate(read), y = 0, step = 0, last = "start";
  if (!steps.length) { console.log(`${await page.title()}\n${(await page.evaluate(controls)).join("\n") || "nothing to touch"}`); await frame("first screen"); }
  else if (every) await frame("start");
  for (const raw of steps) {
    const [, verb, rest] = raw.match(VERB); step++; notes.length = 0;
    try { await act[verb](rest); } catch (e) { failed = true; console.log(`${step}  ${raw}\n     NOT DONE  ${e.message.split("\n")[0].slice(0, 900)}`); await frame(`${raw}: not done`); break; }
    if (!/^(wait|text|copied|shot)$/.test(verb)) await page.waitForTimeout(verb === "scroll" ? 350 : 700);
    if (verb === "shot" || every) await frame(verb !== "shot" ? raw : rest || last);
    if (verb === "shot") continue;
    if (!/^(wait|text|copied)$/.test(verb)) last = raw;
    const now = await page.evaluate(read), old = new Set(before.map(([t]) => t)), fresh = new Set(now.map(([t]) => t)), top = await page.evaluate(() => Math.round(scrollY));
    const came = now.filter(([t]) => !old.has(t)), went = before.filter(([t]) => !fresh.has(t)), cut = t => t.length > 110 ? `${t.slice(0, 107)}...` : t;
    const told = [...notes, ...came.slice(0, 7).map(([t, w]) => `+ ${cut(t)}${where(w)}`), ...(came.length > 7 ? [`+ ${came.length - 7} more lines`] : []), ...went.slice(0, 4).map(([t]) => `- ${cut(t)}`), ...(went.length > 4 ? [`- ${went.length - 4} more lines`] : []), ...(Math.abs(top - y) > 3 ? [`scrolled ${y} to ${top}`] : [])];
    console.log(`${step}  ${raw}\n     ${told.join("\n     ") || "nothing changed that can be read"}`);
    before = now; y = top;
  }
  if (frames.length) { await sheet(browser, frames, out, frames[0].width > 600 ? 1660 : Math.min(frames.length, 4) * (frames[0].width + 14) + 24); console.log(`\npicture: ${out}  (${frames.length} frames)`); }
} finally { await browser.close(); }
process.exitCode = failed ? 1 : 0;
