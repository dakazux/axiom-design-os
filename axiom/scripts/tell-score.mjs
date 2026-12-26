#!/usr/bin/env node
// AXIOM Tell Score. Renders the page and reads computed styles, so Tailwind,
// CSS-in-JS and external stylesheets are all seen the way a visitor sees them.
//
//   node tell-score.mjs <file.html|url> [--waive id:reason] [--json] [--static]
//
// Exit: 0 pass (<15) | 15 refactor (15-30) | 31 hard block (>30)
//       3 static mode found nothing blocking, which is NOT a pass | 2 usage
import { readFileSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { loadPlaywright, toUrl, parseArgs, open, walk, DESKTOP } from "./browser.mjs";

const args = parseArgs(process.argv.slice(2), ["json", "static"]);
const target = args._[0];
if (!target) {
  console.error("Usage: node tell-score.mjs <file.html|url> [--waive id:reason] [--json] [--static]");
  process.exit(2);
}

// id: [number in ai-tell-taxonomy.md, weight, label]
const TELLS = {
  "violet-gradient": [1, 12, "violet/indigo gradient"],
  "violet-accent": [1, 8, "violet/indigo as the default accent"],
  "gradient-text": [2, 12, "gradient-filled text"],
  "glass": [3, 6, "glass panel"],
  "glow-cta": [4, 10, "gradient or glowing button"],
  "soft-shadow": [5, 6, "soft gray shadow under cards"],
  "card-trio": [6, 12, "identical feature-card row"],
  "emoji-icon": [7, 8, "emoji as icon"],
  "centered-hero": [8, 8, "centered title + subtitle + button hero"],
  "eyebrow": [10, 8, "tracked uppercase eyebrow above heading"],
  "pill-badge": [11, 6, "pill badge above the headline"],
  "accent-word": [12, 6, "one word of the headline restyled"],
  "bento": [13, 6, "rounded bento grid"],
  "neon-dark": [14, 12, "near-black ground + single neon accent"],
  "pill-nav": [15, 6, "floating blurred pill nav"],
  "status-dot": [17, 4, "pulsing status dot / availability line"],
  "uniform-reveal": [18, 8, "same reveal on every section"],
  "vague-headline": [19, 8, "vague headline"],
  "cream-terracotta": [20, 12, "cream ground + terracotta accent"],
  "cream-ground": [20, 4, "default cream ground"],
  "stock-serif": [21, 6, "the usual 'premium' display serif"],
  "italic-serif": [22, 6, "massive italic serif headline"],
  "pure-black": [25, 4, "pure black ground"],
  "single-radius": [26, 4, "one border-radius everywhere"],
  "default-face": [27, 6, "default sans as the headline face"],
  "staccato-copy": [28, 6, "staccato or 'not X, just Y' copy"],
  "numbered-labels": [29, 4, "01 / 02 / 03 section labels"],
  "stat-row": [30, 6, "round-number stat row"],
  "logo-marquee": [31, 4, "endless marquee"],
  "cursor-follower": [32, 6, "decoration chasing the mouse"],
  "grain-overlay": [33, 4, "film grain laid over the whole page"]
};

const VAGUE = "\\b(the )?future of\\b|supercharge|unleash|\\bunlock|\\belevate\\b|seamless|revolutioni[sz]|transform (your|the way)|\\b10x\\b|reimagin|redefin|all[- ]in[- ]one|next[- ]gen|ai[- ]powered|effortless|game[- ]?chang|\\bempower|streamline|where .+ meets|geleceğ(i|in)|dönüştür|yeniden tanımla|sınırları (zorla|aş)|potansiyelini|bir üst seviye|bir sonraki seviye|yenilikçi çözüm|kusursuz|hayallerini";
const STACCATO = "\\bno [\\w-]+[.,] no [\\w-]+[.,]|(?:^|[.!?] )(?:it['’]s |this is )?not (?:just )?(?:a |an |another )?[^.!?]{2,40}[.,;—-]+ ?(?:it['’]s|just|but) |^\\s*(?:\\w+\\.\\s+){2}\\w+\\.\\s*$";
const SERIFS = "fraunces|playfair|instrument serif|dm serif|cormorant|\\blora\\b|newsreader|eb garamond|libre baskerville|crimson|recoleta";
const SANS = "^(inter|inter tight|inter variable|geist|space grotesk|manrope|poppins|outfit|dm sans|plus jakarta sans|sora|syne|montserrat|roboto|system-ui|-apple-system|ui-sans-serif|sans-serif|arial|helvetica|helvetica neue|segoe ui)$";

// Runs inside the page. Returns { id: evidence }.
function detect({ VAGUE, STACCATO, SERIFS, SANS }) {
  const found = {};
  const hit = (id, evidence) => { found[id] ??= String(evidence).replace(/\s+/g, " ").trim().slice(0, 140); };

  const ctx = Object.assign(document.createElement("canvas"), { width: 1, height: 1 }).getContext("2d", { willReadFrequently: true });
  const cache = new Map();
  // Any CSS colour -> { l, c, h, a } in OKLCH.
  const lch = css => {
    if (cache.has(css)) return cache.get(css);
    ctx.clearRect(0, 0, 1, 1); ctx.fillStyle = "#000"; ctx.fillStyle = css; ctx.fillRect(0, 0, 1, 1);
    const [r8, g8, b8, a8] = ctx.getImageData(0, 0, 1, 1).data;
    const [r, g, b] = [r8, g8, b8].map(v => (v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
    const L = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
    const M = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
    const S = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
    const A = 1.9779984951 * L - 2.428592205 * M + 0.4505937099 * S;
    const B = 0.0259040371 * L + 0.7827717662 * M - 0.808675766 * S;
    const out = {
      l: 0.2104542553 * L + 0.793617785 * M - 0.0040720468 * S,
      c: Math.hypot(A, B), h: (Math.atan2(B, A) * 180 / Math.PI + 360) % 360, a: a8 / 255
    };
    cache.set(css, out);
    return out;
  };
  const COLOR = /(?:rgba?|hsla?|oklch|oklab|lab|lch|color|color-mix)\((?:[^()]|\([^()]*\))*\)|#[0-9a-f]{3,8}\b/gi;
  const colors = value => (value.match(COLOR) ?? []).map(lch).filter(c => c.a > 0.05);
  const violet = c => c.h >= 268 && c.h <= 318 && c.c > 0.09;
  const isGradient = value => value.includes("gradient(");

  const style = el => getComputedStyle(el);
  const box = el => el.getBoundingClientRect();
  const text = el => (el.textContent ?? "").replace(/\s+/g, " ").trim();
  const name = el => `<${el.tagName.toLowerCase()}${el.classList.length ? "." + [...el.classList].slice(0, 2).join(".") : ""}>`;
  const all = [...document.body.querySelectorAll("*")].filter(el => {
    if (el.closest("svg") && el.tagName !== "svg") return false;
    const b = box(el), s = style(el);
    return b.width > 0 && b.height > 0 && s.visibility !== "hidden";
  });
  const layers = el => [style(el), getComputedStyle(el, "::before"), getComputedStyle(el, "::after")]
    .filter((s, i) => i === 0 || (s.content !== "none" && s.content !== "normal"));
  const face = el => style(el).fontFamily.split(",")[0].replace(/["']/g, "").trim().toLowerCase();
  const boxed = el => {
    const s = style(el);
    return lch(s.backgroundColor).a > 0.05 || s.boxShadow !== "none" || (parseFloat(s.borderTopWidth) > 0 && parseFloat(s.borderLeftWidth) > 0);
  };
  const isButton = el => el.matches("button, [role=button], input[type=submit]") ||
    (el.matches("a") && (lch(style(el).backgroundColor).a > 0.5 || isGradient(style(el).backgroundImage)) && box(el).height >= 28 && box(el).height < 90);
  const shadows = value => value === "none" ? [] : value.split(/,(?![^(]*\))/).map(part => {
    const px = part.replace(COLOR, "").match(/-?[\d.]+px/g)?.map(parseFloat) ?? [];
    return { color: colors(part)[0], blur: px[2] ?? 0, inset: part.includes("inset") };
  }).filter(s => s.color);

  const buttons = all.filter(isButton);
  const headings = all.filter(el => el.matches("h1, h2, h3"));
  const h1 = document.querySelector("h1") ?? headings[0];

  let ground = lch(style(document.body).backgroundColor);
  if (ground.a < 0.5) ground = lch(style(document.documentElement).backgroundColor);
  if (ground.a < 0.5) ground = lch("#fff");
  // A full-bleed wrapper usually paints the real ground in component frameworks.
  const wrapper = all.find(el => { const b = box(el); return b.width >= innerWidth * 0.98 && b.height >= innerHeight * 0.95 && lch(style(el).backgroundColor).a > 0.9; });
  if (wrapper) ground = lch(style(wrapper).backgroundColor);

  // Colour and surface
  let glass = [], soft = [], glow = null;
  for (const el of all) {
    for (const s of layers(el)) {
      const gradient = isGradient(s.backgroundImage);
      const clipped = (s.webkitBackgroundClip || s.backgroundClip || "").includes("text");
      if (gradient && colors(s.backgroundImage).some(violet)) hit("violet-gradient", name(el));
      if (gradient && clipped) hit("gradient-text", `${name(el)} "${text(el)}"`);
      if (/blur\(/.test(s.backdropFilter || s.webkitBackdropFilter || "")) glass.push(el);
      for (const sh of shadows(s.boxShadow)) {
        if (sh.inset) continue;
        if (sh.color.c > 0.08 && sh.blur >= 12) glow ??= el;
        if (sh.color.c < 0.03 && sh.color.a <= 0.3 && sh.blur >= 8 && box(el).width > 120) soft.push(el);
      }
      const animated = s.animationIterationCount.includes("infinite") && s.animationName !== "none";
      const b = box(el);
      if (animated && s === layers(el)[0] && b.width <= 14 && b.height <= 14) hit("status-dot", name(el));
      if (animated && b.width > innerWidth * 1.2 && el.children.length >= 2) hit("logo-marquee", name(el));
    }
  }
  glass = [...new Set(glass)];
  const nav = glass.find(el => ["fixed", "sticky"].includes(style(el).position) && box(el).width < innerWidth * 0.97 && parseFloat(style(el).borderTopLeftRadius) >= box(el).height / 2 - 1);
  if (nav) hit("pill-nav", name(nav));
  const panels = glass.filter(el => el !== nav && !el.matches("header, nav, dialog"));
  if (panels.length) hit("glass", `${panels.length}x, e.g. ${name(panels[0])}`);
  soft = [...new Set(soft)].filter(el => !el.matches("dialog, [popover], [role=dialog]"));
  if (soft.length) hit("soft-shadow", `${soft.length}x, e.g. ${name(soft[0])}`);
  for (const el of buttons) {
    const s = style(el);
    if (isGradient(s.backgroundImage)) hit("glow-cta", `${name(el)} "${text(el)}" gradient`);
    if (shadows(s.boxShadow).some(sh => !sh.inset && sh.color.c > 0.08 && sh.blur >= 12)) hit("glow-cta", `${name(el)} "${text(el)}" glow`);
    if (violet(lch(s.backgroundColor)) && lch(s.backgroundColor).a > 0.5) hit("violet-accent", `${name(el)} "${text(el)}"`);
  }
  // Accents: saturated colours that carry buttons, links, headings.
  const accents = all.filter(el => el.matches("a, button, h1, h2, h3, em, strong, span, svg, div, section"))
    .flatMap(el => [lch(style(el).color), lch(style(el).backgroundColor)]).filter(c => c.a > 0.5 && c.c > 0.07);
  if (ground.l < 0.24) {
    const neon = accents.filter(c => c.l > 0.7 && c.c > 0.13);
    const hues = new Set(accents.map(c => Math.round(c.h / 40)));
    if (neon.length && hues.size <= 2) hit("neon-dark", glow ? `with glow on ${name(glow)}` : "no glow");
    if (ground.l < 0.01) hit("pure-black", "page ground is #000");
  }
  if (ground.l > 0.92 && ground.c >= 0.008 && ground.c <= 0.06 && ground.h >= 55 && ground.h <= 112) {
    const clay = accents.find(c => c.h >= 25 && c.h <= 60 && c.l > 0.4 && c.l < 0.75 && c.c > 0.08);
    if (clay) hit("cream-terracotta", "warm off-white page with a clay accent");
    else hit("cream-ground", "warm off-white page ground");
  }

  // Structure
  for (const parent of all) {
    const kids = [...parent.children].filter(el => box(el).width > 80);
    if (kids.length < 3) continue;
    const rects = kids.map(box);
    const row = rects.filter(r => Math.abs(r.top - rects[0].top) < 3);
    const equal = rects.every(r => Math.abs(r.width - rects[0].width) < rects[0].width * 0.03);
    const short = kids.every(el => text(el).length > 0 && text(el).length < 260);
    if (kids.length % 3 === 0 && row.length === 3 && equal && short && rects[0].width < innerWidth * 0.45) {
      const icons = kids.filter(el => /^\p{Emoji_Presentation}/u.test(text(el)) || [...el.querySelectorAll("svg, img, i")].some(i => box(i).width > 8 && box(i).width <= 72));
      const boxes = kids.filter(el => boxed(el) && parseFloat(style(el).borderTopLeftRadius) >= 6);
      if (icons.length === kids.length || boxes.length === kids.length) hit("card-trio", `${kids.length} equal cards in ${name(parent)}`);
    }
    if (row.length >= 3 && kids.length <= 5) {
      const stats = kids.filter(el => /^[<>~$€₺%]?\s?\d[\d.,]*\s?(\+|%|k\b|k\+|m\b|m\+|x\b|\/7|ms\b)/i.test(text(el)) && text(el).length < 60);
      if (stats.length >= 3) hit("stat-row", stats.map(text).join(" | "));
    }
    if (style(parent).display === "grid" && kids.length >= 4) {
      const round = kids.filter(el => boxed(el) && parseFloat(style(el).borderTopLeftRadius) >= 12);
      const sizes = new Set(rects.map(r => Math.round(r.width / 20)));
      if (round.length === kids.length && sizes.size >= 2) hit("bento", `${kids.length} rounded tiles in ${name(parent)}`);
    }
  }
  if (h1) {
    const s = style(h1), size = parseFloat(s.fontSize), scope = h1.closest("section, header, main > div") ?? h1.parentElement;
    const cta = buttons.filter(el => scope.contains(el) && box(el).top > box(h1).top);
    const mid = box(h1).left + box(h1).width / 2;
    if (["center", "-webkit-center"].includes(s.textAlign) && Math.abs(mid - innerWidth / 2) < 40 && cta.length && box(h1).top < innerHeight) hit("centered-hero", `"${text(h1)}" + ${cta.length} button(s)`);
    if (new RegExp(VAGUE, "iu").test(text(h1))) hit("vague-headline", `"${text(h1)}"`);
    if (new RegExp(SERIFS, "i").test(face(h1))) hit("stock-serif", face(h1));
    if (s.fontStyle === "italic" && size >= 48 && /serif/i.test(s.fontFamily.replace(/sans-serif/gi, ""))) hit("italic-serif", `${Math.round(size)}px`);
    if (new RegExp(SANS, "i").test(face(h1))) hit("default-face", face(h1));
  }
  for (const h of headings.filter(el => el.matches("h1, h2"))) {
    const s = style(h);
    const odd = [...h.querySelectorAll("span, em, i, strong, mark, u")].find(el => {
      const e = style(el), t = text(el);
      return t && t.length < text(h).length * 0.7 && (e.color !== s.color || e.fontStyle !== s.fontStyle || e.fontFamily !== s.fontFamily || (e.textDecorationLine !== s.textDecorationLine));
    });
    if (odd) hit("accent-word", `"${text(odd)}" in "${text(h)}"`);
  }
  const eyebrows = [];
  for (const h of headings) {
    const before = h.previousElementSibling ?? (h.parentElement?.firstElementChild === h ? h.parentElement.previousElementSibling : null);
    if (!before || before.matches("h1,h2,h3,p + p,nav,header,ul,ol,img,picture,video,canvas")) continue;
    const label = text(before), s = style(before.children.length === 1 ? before.children[0] : before), size = parseFloat(s.fontSize);
    if (!label || label.length > 48) continue;
    const caps = s.textTransform === "uppercase" || (label === label.toUpperCase() && /\p{Lu}{3}/u.test(label));
    if (caps && size <= 15 && parseFloat(s.letterSpacing) / size >= 0.04) eyebrows.push(label);
    if (h === h1 && parseFloat(s.borderTopLeftRadius) >= Math.min(box(before).height / 2 - 1, 999) && parseFloat(s.borderTopLeftRadius) > 8) hit("pill-badge", `"${label}"`);
  }
  if (eyebrows.length) hit("eyebrow", `${eyebrows.length}x: ${eyebrows.slice(0, 3).join(" | ")}`);

  const radii = all.filter(el => boxed(el)).map(el => style(el).borderTopLeftRadius).filter(r => r !== "0px");
  if (radii.length >= 8 && new Set(radii).size === 1) hit("single-radius", `${radii[0]} on all ${radii.length} boxes`);

  // Copy
  const leaves = all.filter(el => [...el.childNodes].some(n => n.nodeType === 3 && n.data.trim()));
  const emoji = leaves.filter(el => /\p{Emoji_Presentation}/u.test(text(el)) && !el.closest("[data-user-content], code, pre"));
  if (emoji.length) hit("emoji-icon", `${emoji.length}x, e.g. "${text(emoji[0])}"`);
  const staccato = leaves.find(el => el.matches("h1,h2,h3,p,li,div,span") && new RegExp(STACCATO, "iu").test(text(el)));
  if (staccato) hit("staccato-copy", `"${text(staccato)}"`);
  const numbered = leaves.filter(el => /^(0\d)(\s*[\/.—–-]\s*\D{0,30})?$/.test(text(el)));
  if (numbered.length >= 3) hit("numbered-labels", numbered.slice(0, 4).map(text).join(" "));
  const available = leaves.find(el => /available for (work|hire|freelance|new projects)|currently accepting|yeni projelere açı/i.test(text(el)));
  if (available) hit("status-dot", `"${text(available)}"`);
  const NOISE = /feTurbulence|noise|grain/i;
  const grain = [...document.body.querySelectorAll("*"), document.body].flatMap(el => layers(el).map((s, i) => ({ el, s, i }))).find(({ el, s, i }) => {
    if (s.pointerEvents !== "none" || !["fixed", "absolute"].includes(s.position)) return false;
    const b = i ? { width: parseFloat(s.width), height: parseFloat(s.height) } : box(el);
    return b.width >= innerWidth * 0.95 && b.height >= innerHeight * 0.95 && (NOISE.test(s.backgroundImage) || (!i && (el.matches("svg") ? el : el.querySelector("svg"))?.querySelector("feTurbulence")));
  });
  if (grain) hit("grain-overlay", name(grain.el));
  return found;
}

// Small or glowing things whose centre goes where the mouse goes. A label that
// says what the pointer will do ("drag") has words in it and is not decoration.
async function follower(page) {
  await page.evaluate(() => scrollTo({ top: 0, behavior: "instant" }));
  const near = async (x, y) => {
    await page.mouse.move(x - 40, y - 40); await page.mouse.move(x, y, { steps: 6 }); await page.waitForTimeout(700);
    return page.evaluate(([x, y]) => [...document.body.querySelectorAll("*")].flatMap((el, i) => {
      const s = getComputedStyle(el), b = el.getBoundingClientRect();
      const chases = s.pointerEvents === "none" && ["fixed", "absolute"].includes(s.position) && b.width > 2 && !el.textContent.trim() && Math.hypot(b.left + b.width / 2 - x, b.top + b.height / 2 - y) < 24;
      const spot = [s, getComputedStyle(el, "::before"), getComputedStyle(el, "::after")].some(l => { const m = l.backgroundImage.match(/radial-gradient\([^)]*? at (-?[\d.]+)px (-?[\d.]+)px/); return m && Math.hypot(+m[1] + b.left - x, +m[2] + b.top - y) < 24; });
      return chases || spot ? [`${i}|<${el.tagName.toLowerCase()}${el.classList.length ? `.${el.classList[0]}` : ""}>`] : [];
    }), [x, y]);
  };
  const first = await near(420, 300), second = await near(860, 520);
  return first.find(k => second.includes(k))?.split("|")[1];
}

// Counts elements parked at opacity 0 + offset before anything has scrolled.
function parked() {
  const signature = new Map();
  for (const el of document.body.querySelectorAll("*")) {
    const s = getComputedStyle(el), m = s.transform.match(/matrix\(1, 0, 0, 1, (-?[\d.]+), (-?[\d.]+)\)/);
    const shifted = (m && (m[1] !== "0" || m[2] !== "0")) || (s.translate && s.translate !== "none");
    if (parseFloat(s.opacity) < 0.05 && shifted && el.getBoundingClientRect().height > 24) {
      const key = m ? `${m[1]},${m[2]}` : s.translate;
      signature.set(key, (signature.get(key) ?? 0) + 1);
    }
  }
  return Math.max(0, ...signature.values());
}

async function rendered(chromium) {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage(DESKTOP);
    await open(page, await toUrl(target));
    const count = await page.evaluate(parked);
    await walk(page);
    const found = await page.evaluate(detect, { VAGUE, STACCATO, SERIFS, SANS });
    const chaser = await follower(page).catch(() => null);
    if (chaser) found["cursor-follower"] = `${chaser} follows the mouse and says nothing`;
    if (count >= 4) found["uniform-reveal"] = `${count} elements wait at opacity 0 with the same offset`;
    return found;
  } finally {
    await browser.close();
  }
}

// Fallback without a browser: text patterns only. It can block, never pass.
function staticScan() {
  if (/^https?:/i.test(target)) { console.error("Static mode needs a local file."); process.exit(2); }
  if (!existsSync(target)) { console.error(`Not found: ${target}`); process.exit(2); }
  let source = readFileSync(target, "utf8");
  for (const [tag] of source.matchAll(/<link\b[^>]*>/gi)) {
    const href = /stylesheet/i.test(tag) && tag.match(/href=["']?([^"'\s>]+)/i)?.[1];
    const path = href && !/^(https?:)?\/\//.test(href) && join(dirname(target), href.replace(/[?#].*$/, ""));
    if (path && existsSync(path)) source += `\n${readFileSync(path, "utf8")}`;
  }
  const h1 = (source.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/i)?.[1] ?? "").replace(/<[^>]+>/g, "");
  const violet = "(8b5cf6|7c3aed|6366f1|4f46e5|a855f7|9333ea)";
  const patterns = {
    "violet-gradient": new RegExp(`gradient\\([^;]*#${violet}|(from|via|to)-(purple|violet|indigo)-\\d`, "i"),
    "gradient-text": /bg-clip-text|background-clip:\s*text/i,
    "glass": /backdrop-blur|backdrop-filter:\s*blur/i,
    "soft-shadow": /box-shadow:[^;]*rgba?\(0[, ]+0[, ]+0[,/ ]+0?\.[0-2]\d*\)|\bshadow-(sm|md|lg|xl|2xl)\b/i,
    "emoji-icon": /[\u{1F300}-\u{1FAFF}\u2728]/u,
    "eyebrow": /uppercase\s+tracking-|text-transform:\s*uppercase;\s*letter-spacing:\s*0?\.\d/i,
    "cream-terracotta": /bg-(amber-50|yellow-50|stone-100)[\s\S]*(text|bg)-(orange|red|rose|amber)-7/i,
    "pure-black": /body[^}]*background(-color)?:\s*#000(000)?\b|<body[^>]*\bbg-black\b/i,
    "default-face": /(body|h1)[^{}]*\{[^}]*font-family:\s*["']?(Inter|Geist|Space Grotesk|Poppins)\b/i
  };
  const found = {};
  for (const [id, regex] of Object.entries(patterns)) if (regex.test(source)) found[id] = source.match(regex)[0].slice(0, 80);
  if (new RegExp(VAGUE, "iu").test(h1)) found["vague-headline"] = h1.trim();
  return found;
}

const chromium = args.static ? null : loadPlaywright();
const mode = chromium ? "rendered" : "static";
const found = chromium ? await rendered(chromium) : staticScan();

// Overlapping pairs count once.
if (found["violet-gradient"]) delete found["violet-accent"];

const waivers = Object.fromEntries([].concat(args.waive ?? []).map(entry => {
  const [id, ...reason] = entry.split(":");
  if (!TELLS[id] || !reason.join(":").trim()) {
    console.error(`--waive needs a known id and a reason, e.g. --waive violet-accent:"brand colour since 2014". Ids: ${Object.keys(TELLS).join(", ")}`);
    process.exit(2);
  }
  return [id, reason.join(":").trim()];
}));

const hits = Object.entries(found).map(([id, evidence]) => ({ id, number: TELLS[id][0], weight: TELLS[id][1], label: TELLS[id][2], evidence, waived: waivers[id] ?? null }))
  .sort((a, b) => b.weight - a.weight);
const score = Math.min(100, hits.filter(h => !h.waived).reduce((sum, h) => sum + h.weight, 0));
const verdict = score > 30 ? "HARD BLOCK" : score >= 15 ? "REFACTOR" : mode === "static" ? "UNVERIFIED" : "PASS";

if (args.json) {
  console.log(JSON.stringify({ target, mode, score, verdict, hits }, null, 2));
} else {
  console.log(`Tell Score: ${score}/100  ${verdict}  (${mode})`);
  for (const h of hits) console.log(`  ${h.waived ? "waived" : `+${h.weight}`.padStart(6)}  #${h.number} ${h.id}: ${h.evidence}${h.waived ? `  [${h.waived}]` : ""}`);
  if (mode === "static") console.log("Static mode sees text patterns only. Install Playwright for a real verdict.");
  if (verdict === "PASS") console.log("No tells is not the same as good. Continue with references/critique.md.");
}
process.exitCode = { "HARD BLOCK": 31, REFACTOR: 15, UNVERIFIED: 3, PASS: 0 }[verdict];
