#!/usr/bin/env node
// AXIOM Motion Audit — "unobserved = unbuilt".
// Usage: node scripts/motion-audit.mjs --url http://localhost:3000

import { chromium } from "playwright";

const args = Object.fromEntries(
  process.argv.slice(2).reduce((acc, cur, i, arr) => {
    if (cur.startsWith("--")) acc.push([cur.slice(2), arr[i + 1] ?? true]);
    return acc;
  }, [])
);

const url = args.url || "http://localhost:3000";
const browser = await chromium.launch();
const page = await browser.newPage();
const issues = [];

await page.goto(url, { waitUntil: "networkidle" });
const fps = await page.evaluate(async () => {
  let frames = 0;
  const start = performance.now();
  await new Promise(resolve => {
    function tick() {
      frames++;
      if (performance.now() - start < 3000) requestAnimationFrame(tick);
      else resolve();
    }
    requestAnimationFrame(tick);
  });
  return Math.round(frames / 3);
});
if (fps < 50) issues.push(`FPS ${fps} < 50`);

await page.emulateMedia({ reducedMotion: "reduce" });
await page.goto(url, { waitUntil: "networkidle" });
const hasReducedRule = await page.evaluate(() => {
  for (const sheet of document.styleSheets) {
    try {
      for (const rule of sheet.cssRules) {
        if (rule.media?.mediaText?.includes("prefers-reduced-motion")) return true;
      }
    } catch {}
  }
  return false;
});
if (!hasReducedRule) issues.push("No prefers-reduced-motion rule found");

await page.emulateMedia({ reducedMotion: "no-preference" });
await page.goto(url, { waitUntil: "networkidle" });
const layoutAnimations = await page.evaluate(() => {
  const bad = [];
  for (const sheet of document.styleSheets) {
    try {
      for (const rule of sheet.cssRules) {
        if (rule.type === CSSRule.KEYFRAMES_RULE) {
          for (const kf of rule.cssRules) {
            for (const prop of ["width", "height", "top", "left", "margin"]) {
              if (kf.style.getPropertyValue(prop)) bad.push(`${rule.name}: ${prop}`);
            }
          }
        }
      }
    } catch {}
  }
  return bad;
});
if (layoutAnimations.length) issues.push(`Layout-animating keyframes: ${layoutAnimations.join(", ")}`);

const fadeUpCount = await page.evaluate(() =>
  [...document.querySelectorAll("*")].filter(el => {
    const s = getComputedStyle(el);
    return s.opacity === "0" || (s.transform && s.transform !== "none" && s.transitionProperty?.includes("transform"));
  }).length
);
if (fadeUpCount > 5) issues.push(`Too many transform/opacity-animated elements (${fadeUpCount}) — signature-motion tell`);

await browser.close();

console.log(`\nMotion Audit — ${url}`);
console.log(`FPS sample: ${fps}`);
if (issues.length === 0) {
  console.log("Motion audit clean.");
  process.exit(0);
} else {
  console.log("Issues:");
  issues.forEach(i => console.log(`  - ${i}`));
  process.exit(1);
}
