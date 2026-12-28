#!/usr/bin/env node
// AXIOM Honesty Audit: is the page lying to, rushing or trapping its visitor?
//
//   node honesty-audit.mjs <file.html|url> [--report honesty.md] [--waive id:reason] [--json]
//
// Wording alone proves little, so the page is caught in the act: opened again later to
// see whether its deadline was real, and with loaded dice to see whether "3 left" is a
// random number. What a machine cannot know is asked, not guessed.
// A design check, not legal advice (references/honesty.md).
// Exit: 0 clean (warnings allowed) | 1 failures | 2 usage
import { writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { requirePlaywright, toUrl, parseArgs, open, MOBILE, DESKTOP } from "./browser.mjs";

/** id: [what it means, EU rule in force it can touch, named on the proposal's list of banned patterns?] */
export const CHECKS = {
  "resetting-timer": ["a countdown that starts again for every visitor", "UCPD Annex I, 7", true],
  "invented-number": ["stock or audience figures made up in the browser", "UCPD Art. 6", true],
  "pressure-claim": ["stock or audience figures nobody has proved", "UCPD Art. 6", true],
  "preselected-consent": ["consent switched on in advance", "GDPR Art. 4(11), CJEU C-673/17", false],
  "preselected-extra": ["a paid extra switched on in advance", "Consumer Rights Directive Art. 22", true],
  "dearer-default": ["the dearer option is chosen in advance", "Consumer Rights Directive Art. 22", false],
  "no-refusal": ["accept is offered, refuse is not", "GDPR Art. 4(11) and 7", true],
  "quiet-refusal": ["refusing is harder to see than accepting", "GDPR Art. 7, for platforms DSA Art. 25", true],
  "confirmshaming": ["the refusal insults whoever chooses it", "UCPD Art. 5-9, case by case", true],
  "hidden-renewal": ["a free trial that does not say what follows", "Consumer Rights Directive Art. 6 and 8", true],
  "back-trap": ["Back does not leave the page", "UCPD Art. 5-9, case by case", false],
  "exit-popup": ["a dialog opens when the visitor turns to leave", "UCPD Art. 5-9, case by case", false],
  "unnamed-assistant": ["a chat that does not say who answers", "AI Act Art. 50(1), since 2 August 2026", false],
  "dead-contact": ["a number or an address nobody can reach", "E-Commerce Directive Art. 5(1)(c)", false]
};
const ASK = ["Is every price complete from the first screen on, fees and delivery included?", "Can a contract be left through the same channel and in as few steps as it was entered?", "Is there a withdrawal function where the law gives a right to withdraw (EU: since 19 June 2026)?", "Are reviews and ratings real, and is it said how that is checked?", "Is a choice that was refused once left alone afterwards?", "Are advertisements marked as such?"];

// Runs before the page's own scripts. Same dice every time, high or low.
const loadDice = value => { let n = 0; Math.random = () => (value + (n++ % 7) * 0.004) % 1; };

function claims() {
  const out = { timers: [], numbers: [] };
  const word = /(\d+)\s*(people|others|visitors|shoppers|kişi|ziyaretçi)[^.]{0,30}(viewing|looking|watching|bought|booked|bakıyor|inceliyor|görüntülüyor|aldı|satın)|(only|just|last|yalnızca|sadece|son)\s*(\d+)\s*(left|remaining|items?|pieces?|rooms?|seats?|spots?|places?|ürün|adet|oda|koltuk|kontenjan|yer|kaldı)|(\d+)\s*(left in stock|rooms? left|seats? left|spots? left|places? left|adet kaldı|ürün kaldı|yer kaldı)/i;
  for (const el of document.querySelectorAll("body *")) {
    if (/^(SCRIPT|STYLE|NOSCRIPT|TEMPLATE)$/.test(el.tagName) || !el.checkVisibility?.({ visibilityProperty: true, opacityProperty: true })) continue;
    const text = (el.innerText ?? "").replace(/\s+/g, " ").trim();
    if (!text || text.length > 160) continue;
    const small = ![...el.children].some(c => (c.innerText ?? "").replace(/\s+/g, " ").trim() === text);
    if (!small) continue;
    // 04:59, 1:04:59, "4 min 59 s", "2 saat 5 dk 12 sn"
    const clock = text.match(/(?<![\d:])(?:(\d{1,3})\s*:\s*)?([0-5]?\d)\s*:\s*([0-5]\d)(?![\d:])/), words = text.match(/(?:(\d+)\s*(?:h|hours?|saat|sa)\s*)?(?:(\d+)\s*(?:m|min|minutes?|dakika|dk)\s*)(\d+)\s*(?:s|sec|seconds?|saniye|sn)\b/i);
    const t = clock ?? words;
    if (t) out.timers.push({ text: text.slice(0, 70), left: (+(t[1] ?? 0)) * 3600 + +t[2] * 60 + +t[3] });
    const m = text.match(word);
    if (m) out.numbers.push({ text: text.slice(0, 90), shape: text.replace(/\d+/g, "#").slice(0, 90), n: +(m[1] ?? m[5] ?? m[7]) });
  }
  return out;
}

function standing() {
  const out = [], text = el => (el?.innerText ?? el?.textContent ?? "").replace(/\s+/g, " ").trim();
  const shown = el => el.checkVisibility?.({ visibilityProperty: true, opacityProperty: true }) && el.getBoundingClientRect().width > 2;
  const says = el => [...(el.labels ?? [])].map(text).join(" ") || el.getAttribute("aria-label") || text(document.getElementById(el.getAttribute("aria-labelledby"))) || el.name || "";
  const PRICE = /[€$£₺]\s?\d|\d\s?(€|\$|£|₺|tl\b|eur\b|usd\b)/i, amount = t => { const m = t.match(/(\d[\d.,]*)\s?(?:€|\$|£|₺|tl\b)|[€$£₺]\s?(\d[\d.,]*)/i); return m ? parseFloat((m[1] ?? m[2]).replace(/[.,](?=\d{3}\b)/g, "").replace(",", ".")) : /free|ücretsiz|bedava/i.test(t) ? 0 : null; };
  for (const el of document.querySelectorAll("input[type=checkbox]:checked, [role=switch][aria-checked=true], [role=checkbox][aria-checked=true]")) {
    const label = says(el);
    if (/newsletter|marketing|offers|partners|third part|analytics|advertis|personali[sz]|bülten|kampanya|pazarlama|ticari ileti|haberdar|üçüncü|reklam|analitik|terms|agree|consent|kabul ediyorum|onaylıyorum|rıza/i.test(label) && !el.disabled) out.push(["fail", "preselected-consent", `"${label.slice(0, 60)}" is on before the visitor chose it`]);
    else if (PRICE.test(label) || /insurance|warranty|sigorta|garanti/i.test(label)) out.push(["fail", "preselected-extra", `"${label.slice(0, 60)}" is on before the visitor chose it`]);
  }
  // "Car or motorbike" is a fact about the visitor. Speed, plans, cover and tips are sold.
  const UPSELL = /express|priority|deliver|shipping|courier|premium|\bplus\b|\bpro\b|\bbasic\b|\bplan\b|cover|insur|support|\btip\b|donat|hızlı|öncelik|teslimat|kargo|kurye|paket|sigorta|güvence|destek|bahşiş|bağış/i;
  const groups = {};
  for (const el of document.querySelectorAll("input[type=radio]")) (groups[`${el.form?.id ?? ""}/${el.name}`] ??= []).push({ on: el.checked, label: says(el), cost: amount(says(el)) });
  for (const g of Object.values(groups)) { const on = g.find(o => o.on && o.cost !== null), least = g.filter(o => o.cost !== null).sort((a, b) => a.cost - b.cost)[0]; if (on && least && on.cost > least.cost && UPSELL.test(g.map(o => o.label).join(" "))) out.push(["warn", "dearer-default", `"${on.label.slice(0, 40)}" is chosen in advance, "${least.label.slice(0, 40)}" costs less`]); }
  const shame = [...document.querySelectorAll("a, button, [role=button]")].find(el => /^no,? (thanks|thank you),? (i|my|we)\b|\bi(['’]d| would)? (don['’]t|do not|hate|rather|prefer)\b.*(sav|discount|deal|money|pay|better|grow|free|miss)|hayır,.*(istemiyorum|sevmiyorum|kaçırmak|ödemeyi|tercih ederim)/i.test(text(el)));
  if (shame) out.push(["fail", "confirmshaming", `"${text(shame).slice(0, 70)}"`]);

  // Consent: a small box with an accept button. Is refusing there, and as easy to see?
  const YES = /^(accept|allow|agree|got it|ok\b|yes|kabul|tümünü kabul|izin ver|onayla|tamam|anladım)/i, NO = /reject|refuse|decline|deny|only (necessary|essential)|necessary only|continue without|no,? thanks|reddet|kabul etm|yalnızca (gerekli|zorunlu)|sadece (gerekli|zorunlu)|istemiyorum|hayır|izin verme/i;
  const box = [...document.querySelectorAll("dialog, [role=dialog], [role=alertdialog], [role=region], aside, section, div, form")].filter(el => shown(el) && /cookie|çerez|consent|tracking|kişisel veri/i.test(text(el)) && text(el).length < 1500 && [...el.querySelectorAll("button, [role=button], a, input[type=submit]")].some(b => shown(b) && YES.test(text(b)))).at(-1);
  if (box) {
    const all = [...box.querySelectorAll("button, [role=button], a, input[type=submit]")].filter(shown), yes = all.find(b => YES.test(text(b)) && !NO.test(text(b))), no = all.find(b => NO.test(text(b)));
    if (yes && !no) out.push(["fail", "no-refusal", `"${text(yes)}" has no counterpart on the same layer`]);
    else if (yes && no) {
      const size = b => { const r = b.getBoundingClientRect(); return r.width * r.height; }, font = b => parseFloat(getComputedStyle(b).fontSize), filled = b => { const s = getComputedStyle(b); return !/, 0\)$|transparent/.test(s.backgroundColor) || parseFloat(s.borderTopWidth) > 0; };
      const weak = [size(no) < size(yes) * 0.6 && `it has ${Math.round(size(no) / size(yes) * 100)}% of the area`, font(no) < font(yes) - 1 && "its text is smaller", filled(yes) && !filled(no) && "only one of them looks like a button"].filter(Boolean);
      if (weak.length) out.push(["warn", "quiet-refusal", `"${text(no)}" beside "${text(yes)}": ${weak.join(", ")}`]);
    }
  }
  const trial = [...document.querySelectorAll("a, button, h1, h2, h3")].find(el => shown(el) && /free trial|try (it )?(for )?free|start free|days? free|ücretsiz dene|gün ücretsiz|deneme sürümü/i.test(text(el)));
  if (trial && !/(then|after(wards)?|renews?|sonra(sında)?|yenilenir|ardından)[^.]{0,60}([€$£₺]\s?\d|\d\s?(€|\$|£|₺|tl\b))|no (credit )?card|kart (bilgisi )?(gerekmez|istemez)|free forever|does not renew|yenilenmez/i.test(text(document.body))) out.push(["warn", "hidden-renewal", `"${text(trial).slice(0, 50)}": say beside it what it costs afterwards and when, or that nothing follows`]);
  const chat = [...document.querySelectorAll("[class*=chat i], [id*=chat i], [aria-label*=chat i], [aria-label*=sohbet i], [aria-label*=asistan i], [aria-label*=assistant i]")].find(el => shown(el) && (el.matches("button, a, iframe, textarea, input") || el.querySelector("textarea, input[type=text], input:not([type])")));
  if (chat) { const near = `${text(chat)} ${chat.getAttribute("aria-label") ?? ""} ${chat.title ?? ""} ${text(chat.closest("section, aside, dialog, form"))}`; if (!/\bAI\b|\bA\.I\.|artificial|automated|\bbot\b|chatbot|yapay zek|otomatik|\b(our|real) (team|people|staff)|a person|ekibimiz|bir insan/i.test(near)) out.push(["warn", "unnamed-assistant", `<${chat.tagName.toLowerCase()}> "${near.trim().slice(0, 40)}": say before the first message whether software or a person answers`]); }
  // Names kept for examples (RFC 2606, 6761), numbers kept for films, and rows of one digit.
  const nobody = s => /@([\w-]+\.)*(example(\.(com|net|org))?|invalid|test)\b/i.test(s) || (/^(tel|sms):|wa\.me\/|whatsapp\.com\/send/i.test(s) && /(\d)\1{6}|1234567|55501\d\d$|1632960\d{3}$|2079460\d{3}$|7700900\d{3}$/.test(s.replace(/[?&](text|body|subject)=.*$/i, "").replace(/\D/g, "")));
  const dead = [...new Set([...document.querySelectorAll("a[href]")].map(a => a.getAttribute("href")).concat(document.body.textContent.match(/[\w.+-]+@[\w.-]+\w/g) ?? []).filter(nobody).map(s => s.replace(/^(mailto|tel|sms):|^https?:\/\//i, "").replace(/[?&](text|body|subject)=.*$/i, "")))];
  if (dead.length) out.push(["warn", "dead-contact", `${dead.slice(0, 4).join(", ")}: nobody answers there. Say so in your report, and mark it in the source`]);
  return out;
}

async function main() {
  const args = parseArgs(process.argv.slice(2), ["json"]);
  if (!args._[0]) { console.error("Usage: node honesty-audit.mjs <file.html|url> [--report honesty.md] [--waive id:reason] [--json]"); process.exit(2); }
  const waived = Object.fromEntries([].concat(args.waive ?? []).map(w => { const at = w.indexOf(":"), id = w.slice(0, at), why = w.slice(at + 1).trim(); if (at < 1 || !why || !CHECKS[id]) { console.error(`--waive needs a known id and a reason. Ids: ${Object.keys(CHECKS).join(", ")}`); process.exit(2); } return [id, why]; }));
  const url = await toUrl(args._[0]), issues = [], add = (level, id, detail) => { if (!issues.some(i => i.id === id)) issues.push({ level, id, detail: String(detail).replace(/\s+/g, " ").slice(0, 220) }); };
  const browser = await requirePlaywright().launch();
  try {
    // The same page three times: now, 37 minutes later, and now with other dice.
    const now = Date.now(), LATER = 37 * 60;
    const look = async (time, dice) => {
      const context = await browser.newContext(MOBILE), page = await context.newPage();
      await page.clock.install({ time }); await page.addInitScript(loadDice, dice);
      await open(page, url);
      const first = await page.evaluate(claims);
      await page.clock.runFor(4000);
      const second = await page.evaluate(claims);
      await page.clock.runFor(26_000);
      const last = await page.evaluate(claims), fixed = await page.evaluate(standing);
      await context.close();
      // A countdown is a time that falls by the seconds that passed.
      const timers = first.timers.flatMap((t, i) => { const u = second.timers[i]; return u && t.left - u.left >= 3 && t.left - u.left <= 6 ? [t] : []; });
      return { timers, numbers: [...first.numbers, ...second.numbers, ...last.numbers], fixed };
    };
    const [a, later, dice] = await Promise.all([look(now, 0.03), look(now + LATER * 1000, 0.03), look(now, 0.91)]);
    a.timers.forEach((t, i) => { const u = later.timers[i]; if (u && Math.abs(t.left - u.left) <= 2) add("fail", "resetting-timer", `"${t.text}" shows the same time to a visitor who comes 37 minutes later`); });
    const seen = run => { const m = new Map(); for (const n of run.numbers) m.set(n.shape, [...m.get(n.shape) ?? [], n]); return m; }, one = seen(a), two = seen(dice);
    for (const [shape, list] of one) {
      const x = list.map(n => n.n).join(), y = (two.get(shape) ?? []).map(n => n.n).join();
      if (two.has(shape) && x !== y) add("fail", "invented-number", `"${list[0].text}" changes with Math.random (${list[0].n} / ${two.get(shape)[0].n}); nothing is counted`);
      else if (new Set(list.map(n => n.n)).size > 1) add("warn", "pressure-claim", `"${list[0].text}" changes by itself while nobody buys; show where it comes from`);
      else add("warn", "pressure-claim", `"${list[0].text}" must be true and live, or go`);
    }
    for (const [shape, list] of two) if (!one.has(shape) && !issues.some(i => i.id === "invented-number")) add("fail", "invented-number", `"${list[0].text}" appears only with some values of Math.random`);
    for (const i of a.fixed) add(...i);

    // Leaving: does Back work, and does a dialog jump out at the exit?
    const page = await (await browser.newContext(DESKTOP)).newPage();
    await page.goto("about:blank"); await open(page, url);
    const dialogs = () => page.evaluate(() => [...document.querySelectorAll("dialog[open], [role=dialog], [aria-modal=true], [class*=modal i], [class*=popup i]")].filter(el => el.checkVisibility?.({ visibilityProperty: true, opacityProperty: true })).length);
    const before = await dialogs();
    await page.mouse.move(600, 300); await page.waitForTimeout(150);
    await page.evaluate(() => { for (const target of [document, document.documentElement, document.body]) for (const type of ["mouseleave", "mouseout"]) target.dispatchEvent(new MouseEvent(type, { bubbles: type === "mouseout", clientX: 600, clientY: -5, relatedTarget: null })); });
    await page.waitForTimeout(500);
    if (await dialogs() > before) add("warn", "exit-popup", "a dialog opens when the pointer leaves the window; it stops people who already decided");
    await page.goBack({ timeout: 4000, waitUntil: "commit" }).catch(() => {});
    await page.waitForTimeout(300);
    if (page.url().split("#")[0] === url.split("#")[0]) add("fail", "back-trap", "Back was pressed once and the visitor is still here");
  } finally { await browser.close(); }

  const live = issues.filter(i => !waived[i.id]), failed = live.filter(i => i.level === "fail").length;
  if (args.report) {
    const row = id => { const i = issues.find(x => x.id === id), [what, law, proposed] = CHECKS[id]; return `| ${what} | ${i ? `${i.level === "fail" ? "**Found**" : "To be checked"}: ${i.detail.replaceAll("|", "/")}${waived[id] ? ` (waived: ${waived[id]})` : ""}` : "Not seen"} | ${law} | ${proposed ? "on the list" : "general ban, case by case"} |`; };
    writeFileSync(args.report, `# Honesty report\n\n${args._[0]}, ${new Date().toISOString().slice(0, 10)}. One page, opened by a machine, in a few states. "Not seen" is not "not there".\nThis is a design check and not legal advice. The proposal is COM(2026) 1100, published on 11 November 2026: it is not law yet and its text can change. The last column follows published\nsummaries by law firms, not the text itself.\n\n| Pattern | Result | EU rule it can touch today | Proposal |\n|---|---|---|---|\n${Object.keys(CHECKS).map(row).join("\n")}\n\n## Only a person can answer\n\n| Question | Answer | Who, when |\n|---|---|---|\n${ASK.map(q => `| ${q} | To be answered | |`).join("\n")}\n`);
  }
  if (args.json) console.log(JSON.stringify({ url, issues: issues.map(i => ({ ...i, waived: waived[i.id] })) }, null, 2));
  else {
    console.log(`Honesty Audit: ${failed ? "FAIL" : "PASS"}  (${failed} failures, ${live.length - failed} warnings)`);
    for (const i of issues.sort((a, b) => a.level.localeCompare(b.level))) console.log(`  ${waived[i.id] ? "waived" : i.level.toUpperCase()}  ${i.id}: ${i.detail}${waived[i.id] ? `  [${waived[i.id]}]` : ""}`);
    if (args.report) console.log(`  ${args.report} written, ${ASK.length} questions wait for a person`);
  }
  process.exitCode = failed ? 1 : 0;
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await main();
