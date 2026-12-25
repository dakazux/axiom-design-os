#!/usr/bin/env node
// AXIOM Tell Score — exit code = gate code (0, 15, 31).
// Usage: node scripts/tell-score.mjs build/index.html

import { readFileSync } from "node:fs";

const file = process.argv[2];
if (!file) {
  console.error("Usage: node scripts/tell-score.mjs <file.html>");
  process.exit(2);
}

const html = readFileSync(file, "utf8");

const tells = [
  [/from-(purple|violet|indigo)-\d|#(8b5cf6|7c3aed|6366f1)/i, 5, "violet/indigo gradient"],
  [/bg-clip-text|text-transparent.*bg-gradient|background-clip:\s*text/i, 5, "gradient heading text"],
  [/backdrop-blur|backdrop-filter:\s*blur/i, 3, "glass panel"],
  [/box-shadow:.*rgba\(0,\s*0,\s*0,\s*0\.\d\)/i, 4, "soft gray shadow"],
  [/emoji|[\u{1F300}-\u{1FAFF}]/u, 4, "emoji as icon"],
  [/uppercase\s+tracking-|text-transform:\s*uppercase;\s*letter-spacing:\s*0\.[1-9]/i, 4, "tracked uppercase eyebrow"],
  [/rounded-full[^"]*"[^>]*>\s*(New|Beta|Alpha)\s*</i, 3, "pill badge above hero"],
  [/bg-(zinc-9|neutral-9|black).*text-(emerald|cyan|lime|fuchsia|violet)-4/i, 5, "near-black + neon + glow"],
  [/rounded-full[^"]*backdrop-blur/i, 3, "floating pill nav + blur"],
  [/fade-and-rise|animate-fade-up|opacity:\s*0;\s*transform:\s*translateY/i, 3, "fade-and-rise on sections"],
  [/bg-(amber-50|yellow-50|stone-100).*text-(orange-7|red-7|rose-7|amber-7)/i, 5, "cream + terracotta"],
  [/#000000|#000\b|bg-black\b/i, 2, "pure black dark mode"],
  [/font-family:\s*Inter\b|font-family:\s*ui-sans-serif/i, 3, "Inter / system default"]
];

let raw = 0;
const hits = [];
for (const [regex, weight, label] of tells) {
  if (regex.test(html)) {
    raw += weight;
    hits.push(`  +${weight}  ${label}`);
  }
}
raw = Math.min(raw, 100);

const credits = [
  [/font-variation-settings|font-feature-settings|letter-spacing:\s*-0\.0[1-9]/i, 8, "original type system"],
  [/display:\s*grid|grid-template-columns:\s*(repeat|[1-9])/i, 6, "editorial grid"],
  [/aria-live="polite"|data-state="(loading|empty|error|success)"/i, 8, "designed micro-states"],
  [/--radius-(sm|md|lg):/i, 4, "scaled radius tokens"],
  [/@media\s*\(prefers-reduced-motion:\s*reduce\)/i, 6, "reduced-motion signature"]
];

let credit = 0;
const creditsHit = [];
for (const [regex, value, label] of credits) {
  if (regex.test(html)) {
    credit += value;
    creditsHit.push(`  -${value}  ${label}`);
  }
}

const score = Math.max(0, raw - credit);

console.log(`Tell Score: ${score}/100`);
console.log(`Raw: ${raw}  Credits: ${credit}`);
if (hits.length) {
  console.log("\nTriggered tells:");
  console.log(hits.join("\n"));
}
if (creditsHit.length) {
  console.log("\nCraft credits:");
  console.log(creditsHit.join("\n"));
}

if (score > 30) {
  console.log("\nHARD BLOCK — AI default. Refactor required.");
  process.exit(31);
} else if (score > 14) {
  console.log("\nWARN — refactor tells one by one.");
  process.exit(15);
} else {
  console.log("\nPASS — craft floor met.");
  process.exit(0);
}
