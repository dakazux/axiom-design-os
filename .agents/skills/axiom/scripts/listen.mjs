#!/usr/bin/env node
// AXIOM Listen: walk a page without seeing it.
//
//   node listen.mjs <file.html|url>                       what a visitor hears on arrival
//   node listen.mjs <target> --do "heading; heading; next; press"
//   node listen.mjs <target> --do "control:Email; type:a@b.c; button:Send"
//
// Prints only what the accessibility tree says, never what the page looks like. Give a
// reviewer a task and this command, not the screenshots: where they get lost, so will
// someone with a screen reader. Every call starts from the beginning and repeats the
// steps, so add to the list as you go.
//
//   next, back [n]         the next or previous thing in reading order
//   heading, landmark, control, link, button, field [:words]   jump, optionally by name
//   press                  activate what you are on       type:<text>   write into it
//   key:<name>             Escape, ArrowDown, Tab ...     read [n]      the next n things
//
// This is Chromium's accessibility tree, not NVDA, JAWS or VoiceOver. It finds silence
// and nonsense; a person who uses a screen reader finds the rest.
// Exit: 0 walked | 1 a step found nothing, or an action stayed silent | 2 usage
import { requirePlaywright, toUrl, parseArgs, open, DESKTOP } from "./browser.mjs";

const args = parseArgs(process.argv.slice(2), ["json"]);
if (!args._[0]) { console.error('Usage: node listen.mjs <file.html|url> [--do "heading; next; press"]'); process.exit(2); }
const url = await toUrl(args._[0]), steps = (args.do ?? "").split(";").map(s => s.trim()).filter(Boolean);
const KINDS = { heading: /^heading$/, landmark: /^(banner|navigation|main|contentinfo|complementary|search|region|form)$/, link: /^link$/, button: /^button$/, field: /^(textbox|searchbox|combobox|checkbox|radio|switch|slider|spinbutton|listbox)$/, control: /^(link|button|textbox|searchbox|combobox|checkbox|radio|switch|slider|spinbutton|listbox|tab|menuitem|option|DisclosureTriangle)$/ };
const VERBS = /^(next|back|read|press|type|key|heading|landmark|control|link|button|field)(?:\s+(\d+)|\s*:\s*(.+))?$/i;
const bad = steps.find(s => !VERBS.test(s));
if (bad) { console.error(`Do not know "${bad}". Steps: next, back, read, press, type:, key:, ${Object.keys(KINDS).join(", ")}`); process.exit(2); }

const browser = await requirePlaywright().launch(), out = [];
let trouble = 0;
const say = text => { out.push(text); };
try {
  const page = await browser.newPage(DESKTOP), cdp = await page.context().newCDPSession(page);
  await cdp.send("Accessibility.enable"); await cdp.send("DOM.enable");
  // Nothing real is sent: outside this machine only reading is allowed.
  if (!/^http:\/\/(127\.0\.0\.1|localhost)[:/]/.test(url)) await page.route("**/*", r => ["GET", "HEAD"].includes(r.request().method()) ? r.continue() : r.abort());
  await open(page, url);

  const value = p => p?.value, prop = (n, name) => value(n.properties?.find(p => p.name === name)?.value);
  /** Everything a screen reader would stop at, in reading order. */
  async function tree() {
    const { nodes } = await cdp.send("Accessibility.getFullAXTree"), byId = new Map(nodes.map(n => [n.nodeId, n])), list = [], live = [];
    const visit = (n, inside) => {
      if (!n) return;
      const role = value(n.role) ?? "", name = (value(n.name) ?? "").replace(/\s+/g, " ").trim(), loud = prop(n, "live");
      if (!n.ignored && loud && loud !== "off") { const words = []; const gather = m => { if (!m) return; if (value(m.role) === "StaticText" && !m.ignored) words.push(value(m.name)); m.childIds?.forEach(id => gather(byId.get(id))); }; gather(n); live.push(words.join(" ").replace(/\s+/g, " ").trim() || name); }
      const stop = !n.ignored && (KINDS.control.test(role) || KINDS.heading.test(role) || (KINDS.landmark.test(role) && (name || !/region|form/.test(role))) || /^(image|img|dialog|alertdialog|alert|status|table|list|progressbar|meter)$/.test(role) || (role === "StaticText" && name && !inside));
      if (stop) list.push({ id: n.backendDOMNodeId, role, name, n });
      const swallow = inside || (stop && (KINDS.control.test(role) || KINDS.heading.test(role) || /^(image|img)$/.test(role)));
      n.childIds?.forEach(id => visit(byId.get(id), swallow));
    };
    visit(nodes[0], false);
    return { list, live, title: value(nodes[0]?.name) ?? "", focus: list.find(x => prop(x.n, "focused"))?.id };
  }
  const phrase = ({ role, name, n }) => {
    if (role === "StaticText") return name;
    const bits = [role === "heading" ? `heading ${prop(n, "level") ?? ""}`.trim() : role === "contentinfo" ? "footer" : role === "banner" ? "header" : role === "DisclosureTriangle" ? "disclosure" : role.replace("textbox", "text field"), name ? `"${name}"` : KINDS.control.test(role) || /^(image|img)$/.test(role) ? "WITHOUT A NAME" : ""];
    const v = value(n.value); if (v !== undefined && v !== "" && v !== name) bits.push(`contains "${v}"`);
    const checked = prop(n, "checked"), pressed = prop(n, "pressed"), expanded = prop(n, "expanded");
    if (checked !== undefined) bits.push(checked === "true" || checked === true ? "checked" : "not checked");
    if (pressed !== undefined) bits.push(pressed === "true" || pressed === true ? "pressed" : "not pressed");
    if (expanded !== undefined) bits.push(expanded ? "open" : "closed");
    if (prop(n, "selected")) bits.push("selected");
    if (prop(n, "required")) bits.push("required");
    if (prop(n, "invalid") && prop(n, "invalid") !== "false") bits.push("invalid");
    if (prop(n, "disabled")) bits.push("not available");
    const more = value(n.description); if (more) bits.push(`(${more})`);
    return bits.filter(Boolean).join(", ");
  };
  let now = await tree(), at = -1;
  const place = id => now.list.findIndex(x => x.id === id);
  say(`page "${now.title}"${now.title ? "" : " WITHOUT A TITLE"}; ${now.list.filter(x => KINDS.heading.test(x.role)).length} headings, ${now.list.filter(x => KINDS.landmark.test(x.role)).length} landmarks, ${now.list.filter(x => KINDS.control.test(x.role)).length} controls`);
  if (!steps.length) { for (const x of now.list.slice(0, 25)) say(phrase(x)); if (now.list.length > 25) say(`... and ${now.list.length - 25} more`); }

  /** After an action: what would be spoken without asking? */
  async function act(doing) {
    const before = now, here = now.list[at], was = phrase(here), look = await page.evaluate(() => document.body.innerText), address = page.url();
    await doing(here);
    await page.waitForTimeout(700);
    now = await tree();
    const heard = [];
    if (now.title !== before.title || page.url().split("#")[0] !== address.split("#")[0]) heard.push(`page "${now.title}"`);
    now.live.forEach((t, i) => { if (t && t !== before.live[i]) heard.push(`announced: ${t}`); });
    const still = place(here.id), moved = now.focus && now.focus !== here.id && now.focus !== before.focus;
    if (moved) { at = place(now.focus); heard.push(`focus moves to ${phrase(now.list[at])}`); }
    else if (still >= 0) { at = still; if (phrase(now.list[still]) !== was) heard.push(phrase(now.list[still])); }
    else { at = Math.min(at, now.list.length - 1) - 1; heard.push("the thing you were on is gone, and focus with it"); trouble++; }
    if (!heard.length) { const changed = await page.evaluate(() => document.body.innerText) !== look; if (changed) trouble++; heard.push(changed ? "SILENCE, but the page changed" : "nothing changes"); }
    return heard;
  }
  for (const step of steps) {
    const [, verb_, count, words] = step.match(VERBS), verb = verb_.toLowerCase();
    let heard;
    if (verb === "next" || verb === "back") { at = Math.max(0, Math.min(now.list.length - 1, at + (verb === "next" ? 1 : -1) * +(count ?? 1))); heard = [phrase(now.list[at])]; }
    else if (verb === "read") { heard = now.list.slice(at + 1, at + 1 + +(count ?? 5)).map(phrase); at = Math.min(now.list.length - 1, at + +(count ?? 5)); }
    else if (KINDS[verb]) {
      const fits = x => KINDS[verb].test(x.role) && (!words || x.name.toLocaleLowerCase().includes(words.toLocaleLowerCase())), ahead = now.list.findIndex((x, i) => i > at && fits(x)), any = ahead >= 0 ? ahead : now.list.findIndex(fits);
      if (any < 0) { heard = [`no ${verb}${words ? ` "${words}"` : ""} here`]; trouble++; } else { at = any; heard = [`${ahead < 0 ? "(from the top) " : ""}${phrase(now.list[at])}`]; }
    } else if (at < 0) { heard = ["you are not on anything yet"]; trouble++; }
    else heard = await act(async here => {
      await cdp.send("DOM.focus", { backendNodeId: here.id }).catch(() => {});
      if (verb === "type") await page.keyboard.type(words ?? "");
      else if (verb === "key") await page.keyboard.press(words ?? "Tab").catch(() => {});
      else {
        // Screen readers click for you; a real click also works on things without a key handler.
        const { object } = await cdp.send("DOM.resolveNode", { backendNodeId: here.id });
        await cdp.send("Runtime.callFunctionOn", { objectId: object.objectId, functionDeclaration: "function () { (this.nodeType === 1 ? this : this.parentElement).click(); }", userGesture: true });
      }
    });
    if (/WITHOUT A NAME/.test(heard.join()) ) trouble++;
    say(`> ${step}`); heard.forEach(h => say(`  ${h}`));
  }
} finally { await browser.close(); }
if (args.json) console.log(JSON.stringify({ url, steps, heard: out, trouble }, null, 2));
else console.log(`${out.join("\n")}${steps.length ? `\n\n${trouble ? `${trouble} step(s) lead nowhere or are not heard` : "Every step was heard"}` : ""}`);
process.exitCode = trouble ? 1 : 0;
