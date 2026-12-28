// Shared by every AXIOM audit script. Kept byte-identical in axiom/ and
// axiom-effect-research/ so each skill still works when installed alone.
import { createRequire } from "node:module";
import { execSync } from "node:child_process";
import { existsSync, readFile } from "node:fs";
import { createServer } from "node:http";
import { basename, dirname, extname, join, relative, resolve, sep } from "node:path";

const launchOrExplain = chromium => options => chromium.launch(options).catch(error => {
  console.error(`Chromium did not start: ${error.message.split("\n")[0]}\nTry: npx playwright install chromium`);
  process.exit(2);
});

/** Find Playwright in the project, next to the skill, or installed globally. */
export function loadPlaywright() {
  const bases = [join(process.cwd(), "noop.js"), import.meta.url];
  try {
    bases.push(join(execSync("npm root -g", { stdio: ["ignore", "pipe", "ignore"] }).toString().trim(), "noop.js"));
  } catch {}
  for (const base of bases) {
    for (const name of ["playwright", "@playwright/test", "playwright-core"]) {
      try {
        const { chromium } = createRequire(base)(name);
        if (chromium) return { launch: launchOrExplain(chromium) };
      } catch {}
    }
  }
  return null;
}

export function requirePlaywright() {
  const chromium = loadPlaywright();
  if (chromium) return chromium;
  console.error("Playwright is required: npm install -D playwright && npx playwright install chromium");
  process.exit(2);
}

const TYPES = { ".html": "text/html", ".css": "text/css", ".js": "text/javascript", ".mjs": "text/javascript", ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".webp": "image/webp", ".avif": "image/avif", ".gif": "image/gif", ".woff2": "font/woff2", ".woff": "font/woff", ".mp4": "video/mp4" };

/**
 * Accept a URL or a local file. Files are served on 127.0.0.1 while the script
 * runs, because on file:// browsers hide stylesheets and refuse preloaded fonts.
 */
export async function toUrl(target) {
  if (/^(https?|file|data):/i.test(target)) return target;
  const path = resolve(target);
  if (!existsSync(path)) {
    console.error(`Not found: ${target}`);
    process.exit(2);
  }
  // Serve the working folder when the page is inside it, so ../shared.css works.
  const inside = relative(process.cwd(), path);
  const root = inside && !inside.startsWith("..") && resolve(inside) === path ? process.cwd() : dirname(path);
  const server = createServer((request, response) => {
    let file;
    try { file = resolve(root, `.${decodeURIComponent(new URL(request.url, "http://x").pathname)}`); } catch { response.writeHead(400).end(); return; }
    if (file !== root && !file.startsWith(root + sep)) { response.writeHead(403).end(); return; }
    readFile(file, (error, data) => {
      // Nobody ships a favicon with a draft; do not report it as an error.
      if (error) { response.writeHead(basename(file) === "favicon.ico" ? 204 : 404).end(); return; }
      response.writeHead(200, { "content-type": `${TYPES[extname(file).toLowerCase()] ?? "application/octet-stream"}${/html|css|javascript|json/.test(TYPES[extname(file).toLowerCase()] ?? "") ? "; charset=utf-8" : ""}` }).end(data);
    });
  });
  await new Promise(done => server.listen(0, "127.0.0.1", done));
  server.unref();
  return `http://127.0.0.1:${server.address().port}/${relative(root, path).split(sep).map(encodeURIComponent).join("/")}`;
}

/** Tiny argv parser: `--key value`, `--flag`, repeated keys become arrays. */
export function parseArgs(argv, flags = []) {
  const out = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (!arg.startsWith("--")) { out._.push(arg); continue; }
    const key = arg.slice(2);
    const value = flags.includes(key) ? true : argv[++i];
    if (value === undefined) { console.error(`--${key} needs a value`); process.exit(2); }
    out[key] = key in out ? [].concat(out[key], value) : value;
  }
  return out;
}

export const MOBILE = {
  viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true,
  userAgent: "Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Mobile Safari/537.36"
};
export const DESKTOP = { viewport: { width: 1280, height: 800 } };

/** Load, tolerate long-polling pages, and wait for fonts. */
export async function open(page, url) {
  const response = await page.goto(url, { waitUntil: "load", timeout: 30_000 });
  if (response && response.status() >= 400) {
    console.error(`${url} answered ${response.status()}`);
    process.exit(2);
  }
  await page.waitForLoadState("networkidle", { timeout: 5_000 }).catch(() => {});
  await page.evaluate(() => document.fonts?.ready.then(() => true)).catch(() => {});
}

/** Walk the page so lazy images load and scroll-triggered content settles. */
export async function walk(page) {
  await page.evaluate(async () => {
    const step = innerHeight * 0.7;
    for (let y = 0; y < document.documentElement.scrollHeight; y += step) {
      scrollTo({ top: y, behavior: "instant" });
      await new Promise(done => setTimeout(done, 120));
    }
    scrollTo({ top: 0, behavior: "instant" });
    await new Promise(done => setTimeout(done, 200));
  });
}

/** Add CSS from outside. A style tag would be refused by a page with a strict policy. */
export const addRules = (page, css) => page.evaluate(css => { const sheet = new CSSStyleSheet(); sheet.replaceSync(css); document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet]; }, css);

const ROLES = ["button", "link", "checkbox", "radio", "tab", "switch", "menuitem", "option"];
/** Where a finger can get: not parked beside the page like a skip link. A hidden tick box counts by its label. */
const inReach = el => { const box = el.labels?.[0] ?? el, r = box.getBoundingClientRect(); return r.width > 1 && r.height > 1 && r.right > 0 && r.bottom + scrollY > 0 && getComputedStyle(box).clipPath !== "inset(50%)"; };
/** The first of a list that a visitor can see, one in reach before one that is not. */
export async function visible(list, any = true) {
  let parked = null;
  for (let i = 0, n = Math.min(await list.count(), 12); i < n; i++) { const one = list.nth(i); if (!(await one.isVisible())) continue; if (await one.evaluate(inReach)) return one; parked ??= one; }
  return any ? parked : null;
}
/** What a visitor means by "tap Reserve": a control with that name, else its label, else plain text. */
export async function findTap(page, name) {
  for (const any of [false, true]) {
    for (const exact of [true, false]) for (const role of ROLES) { const hit = await visible(page.getByRole(role, { name, exact }), any); if (hit) return { hit, named: true }; }
    const label = await visible(page.locator("label", { hasText: name }), any);
    if (label) return { hit: label, named: true };
  }
  const text = await visible(page.getByText(name));
  return text ? { hit: text, named: false } : null;
}

/**
 * Many screens on one picture, each at its true size or smaller. One look at a sheet costs
 * a reader about a quarter of what the same screens cost one by one.
 * frames: { png: Buffer, name, width, height, from } with `from` the part of a long picture to show.
 */
export async function sheet(browser, frames, path, width = 1640) {
  const page = await browser.newPage({ viewport: { width, height: 400 } });
  await page.setContent(`<body style="margin:0;padding:12px;box-sizing:border-box;background:#8a8a8a;color:#fff;font:600 15px/22px system-ui;display:flex;flex-wrap:wrap;gap:14px">${frames.map(f => `<div style="width:${f.width}px"><p style="margin:0;height:22px;overflow:hidden;white-space:nowrap;text-overflow:ellipsis">${f.name.replace(/[&<]/g, c => `&#${c.charCodeAt()};`)}</p><div style="height:${f.height}px;overflow:hidden"><img width="${f.width}" style="display:block;margin-top:${-(f.from ?? 0)}px" src="data:image/png;base64,${f.png.toString("base64")}"></div></div>`).join("")}`);
  await page.waitForFunction(() => [...document.images].every(i => i.complete && i.naturalWidth));
  await page.screenshot({ path, fullPage: true }); await page.close();
}
