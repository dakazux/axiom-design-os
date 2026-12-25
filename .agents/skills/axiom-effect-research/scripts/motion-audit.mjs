#!/usr/bin/env node

import { readFileSync, writeFileSync } from "node:fs";

const [, , url, specArg, outputArg] = process.argv;
const specFile = specArg && specArg.endsWith(".json") ? specArg : null;
const outputFile = outputArg ?? (specArg && !specArg.endsWith(".json") ? specArg : "motion-audit.json");

if (!url) {
  console.error("Usage: node scripts/motion-audit.mjs <url> [motion-spec.json] [output.json]");
  process.exit(2);
}

const spec = specFile ? JSON.parse(readFileSync(specFile, "utf8")) : {};

let chromium;
try {
  ({ chromium } = await import("playwright"));
} catch {
  console.error("Playwright is required: npm install -D playwright");
  process.exit(2);
}

const browser = await chromium.launch({ headless: true });
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  const consoleErrors = [];
  page.on("console", message => {
    if (message.type() === "error") consoleErrors.push(message.text());
  });
  page.on("pageerror", error => consoleErrors.push(error.message));

  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto(url, { waitUntil: "networkidle", timeout: 30_000 });
  await page.waitForTimeout(100);

  const measured = await page.evaluate(() => {
    const animations = typeof document.getAnimations === "function" ? document.getAnimations() : [];
    return animations.map((animation, index) => {
      const effect = animation.effect;
      const timing = effect?.getComputedTiming?.() ?? {};
      const target = effect?.target;
      const style = target ? getComputedStyle(target) : {};
      return {
        index,
        type: target?.tagName?.toLowerCase() ?? "unknown",
        durationMs: typeof timing.duration === "number" ? timing.duration : null,
        easing: style.animationTimingFunction || style.transitionTimingFunction || null
      };
    });
  });

  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.reload({ waitUntil: "networkidle", timeout: 30_000 });
  const reducedMotion = await page.evaluate(() => ({
    matches: matchMedia("(prefers-reduced-motion: reduce)").matches,
    runningAnimations: typeof document.getAnimations === "function" ? document.getAnimations().length : null
  }));

  const targets = spec.animations ?? spec.motion ?? [];
  const deviations = targets.map((target, index) => {
    const actual = measured[index];
    return {
      target,
      actual: actual ?? null,
      durationDeltaMs: actual?.durationMs != null && target.durationMs != null
        ? actual.durationMs - target.durationMs
        : null,
      easingMatches: target.easing == null || actual?.easing === target.easing
    };
  });

  const report = { url, specFile: specFile ?? null, consoleErrors, measured, reducedMotion, deviations };
  writeFileSync(outputFile, JSON.stringify(report, null, 2));
  console.log(JSON.stringify(report, null, 2));
} finally {
  await browser.close();
}
