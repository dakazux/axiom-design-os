// Shared by every AXIOM audit script. Kept byte-identical in axiom/ and
// axiom-effect-research/ so each skill still works when installed alone.
import { createRequire } from "node:module";
import { execSync } from "node:child_process";
import { existsSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { join, resolve } from "node:path";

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
        if (chromium) return chromium;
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

/** Accept a URL or a local file path. */
export function toUrl(target) {
  if (/^(https?|file|data):/i.test(target)) return target;
  const path = resolve(target);
  if (!existsSync(path)) {
    console.error(`Not found: ${target}`);
    process.exit(2);
  }
  return pathToFileURL(path).href;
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
