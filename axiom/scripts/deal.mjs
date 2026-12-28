#!/usr/bin/env node
// AXIOM Deal. Left alone, a model picks its most likely design every time.
// This deals three hands from outside the model, so the starting point is
// chance and the work is judgement. See references/directions.md.
//
//   node deal.mjs --register cinematic|editorial|instrumental|minimal [--seed n] [--no-history]
import { randomInt } from "node:crypto";
import { appendFileSync, existsSync, mkdirSync, readFileSync } from "node:fs";
import { parseArgs } from "./browser.mjs";

const args = parseArgs(process.argv.slice(2), ["no-history", "json"]);
const REGISTERS = { sinematik: "cinematic", "enstrümantal": "instrumental" };
const register = REGISTERS[args.register] ?? args.register;
if (!["cinematic", "editorial", "instrumental", "minimal"].includes(register)) {
  console.error("Usage: node deal.mjs --register cinematic|editorial|instrumental|minimal [--seed n] [--no-history]");
  process.exit(2);
}

// Letters after the id: registers the card suits (c, e, i, m).
const DECK = {
  composition: [
    ["edge-title", "cei", "The title is larger than the screen and cropped by one edge. On a phone it is cropped too, on purpose, and still readable."],
    ["object-first", "cim", "One object fills the first screen; words are a caption at its foot. No headline above the fold on phones."],
    ["ledger", "eim", "The page is a table of real entries. Rows are the interface; tapping one opens it in place."],
    ["split-tempo", "ce", "Two columns that move at different rates on desktop. On phones they interleave into one uneven rhythm, not two stacks."],
    ["index-page", "em", "Open on the contents, not a pitch: a dense list of everything here, set as large as it will go."],
    ["single-sentence", "em", "One full sentence is the whole first screen, set as body text at display size, with links inside the sentence."],
    ["map", "ci", "A plan, section or diagram of the subject is the navigation. Content hangs off places in it."],
    ["bottom-weight", "cm", "Everything gathers at the bottom third, near the thumb. The top is empty and meant."],
    ["interrupted-column", "e", "One reading column, repeatedly broken by full-bleed plates that ignore its margins."],
    ["working-tool", "i", "The first screen is the product doing its job, under one large line that asks or answers the visitor's question. Sample data leaves with the first real input."],
    ["filmstrip", "ce", "A sideways strip is the main axis, with the vertical page as its frame."],
    ["margin-notes", "ei", "Main text plus a live margin of figures, prices, sources. On phones the notes fold in after the line they belong to."]
  ],
  type: [
    ["two-sizes", "eim", "Two sizes on the first screen: one line or figure as large as it will go, one size for the rest. Nothing between."],
    ["narrow-tall", "ce", "Compressed face at great height, tight leading, two or three words a line."],
    ["wide-low", "ci", "Extended face, short words, set wide. Phones get fewer words, not smaller ones."],
    ["text-serif-large", "e", "A text serif used far above its intended size, regular weight, no italics."],
    ["slab-plain", "ei", "Sturdy slab for headings, same family for text. Reads like a manual someone cared about."],
    ["humanist-only", "eim", "One humanist sans, two weights, generous size. Character comes from spacing."],
    ["grotesque-rough", "ce", "An early, uneven grotesque; keep its quirks and let it be heavy."],
    ["rounded-technical", "im", "A rounded or engineered sans as on equipment labels, with real numerals doing the display work."],
    ["contrast-pair", "ce", "Two faces that disagree: one ornamental, one blunt. Strict roles, never mixed in a line."],
    ["bitmap-or-stencil", "ci", "A face with visible construction, used once at size. Everything else stays quiet."],
    ["blackletter-or-script-once", "ce", "A historical form used for the name alone, because the subject has that history."],
    ["numerals-lead", "im", "Figures are the display type. Pick the face for its numerals and set words around them."]
  ],
  colour: [
    ["one-field", "cem", "One saturated colour covers the whole first screen, sampled from the subject. Text in its own darkest shade."],
    ["two-inks", "ei", "Two inks and their overprint, like a cheap two-colour job. No greys."],
    ["photo-owns", "ce", "Interface is black, white and nothing else; every colour comes from the pictures."],
    ["dark-hued", "ci", "Dark ground with an obvious hue (green, oxblood, navy), light text tinted the same way, no bright accent."],
    ["pale-cold", "im", "Cold pale ground, near-black text, one signal colour only for things you can press."],
    ["mid-tone", "cem", "Mid-tone ground, neither light nor dark mode. Both black and white sit on it."],
    ["section-shift", "ce", "The ground changes with the content, each colour taken from that section's subject."],
    ["unlikely-pair", "cei", "Two colours that are usually avoided together, both strong, in very unequal amounts."],
    ["material-colour", "ecm", "Colours measured from one physical material in the subject: its lit side, shade and edge."],
    ["status-colours", "i", "Colour carries state only. A page with nothing to report is almost monochrome."]
  ],
  material: [
    ["macro", "ce", "Extreme close-ups. Scale is lost first, then explained. Needs real photographs."],
    ["cutouts", "ec", "Objects cut from their background, sitting on the page and overlapping type. Photographs, or paper shapes that never pretend to be one."],
    ["drawn-lines", "eim", "Line drawings with one stroke weight, explaining how the thing works."],
    ["real-interface", "i", "True interface fragments at true size, with plausible data. No device frames."],
    ["documents", "ei", "The subject's own papers: receipts, plans, labels, logs, reproduced as they are."],
    ["type-only", "em", "No pictures. The words carry it, so the words must be good."],
    ["surface", "cm", "One physical surface, lit and slightly moving, with type pressed into or lying on it. Needs a scan or photograph of the real one."],
    ["sequence", "ce", "The same view many times: hours, stages, iterations. The difference is the story. Photographed or drawn, all by one hand."],
    ["diagram-true", "im", "One accurate diagram drawn from real numbers, big enough to read on a phone."],
    ["people-at-work", "ce", "Hands and tools, mid-task, never looking at the camera. Needs real photographs."]
  ],
  signature: [
    ["collapse", "cem", "effects/collapse.html: the opening title becomes the bar, tied to scroll."],
    ["chapters", "ce", "effects/chapters.html: a pinned picture wiped to the next state by scroll."],
    ["morph", "eim", "effects/morph.html: the tapped thing becomes the next screen."],
    ["rail", "cei", "effects/rail.html: sideways frames whose pictures drift inside them."],
    ["scrub", "ci", "effects/scrub.html: turn or age the subject with a thumb."],
    ["deck", "ci", "effects/deck.html: cards thrown by hand."],
    ["relief", "cm", "effects/relief.html: a surface lit by the finger."],
    ["sheet", "im", "effects/sheet.html: detail arrives from below and is dismissed with a flick."],
    ["camera", "cei", "effects/camera.html: one large drawing; scrolling carries the viewpoint to each part."],
    ["headline", "ce", "effects/headline.html: the sentence itself moves, set line by line and pulled apart by the thumb."],
    ["crossing", "eim", "effects/crossing.html: the tapped picture travels to the next page, a real page with its own address."],
    ["grains", "ci", "effects/grains.html: a word of loose matter the finger ploughs through. Only if the subject is many small things."],
    ["own", "cei", "No recipe. Name one physical behaviour of the subject (it folds, pours, clicks, dries) and build that."],
    ["press-only", "me", "effects/press.html on controls and nothing else. Stillness is the signature; the type has to earn it."]
  ],
  shell: [
    ["thumb-bar", "ci", "Phone navigation is a bottom bar with two or three words, no icons without labels."],
    ["index-sheet", "cem", "One word at the bottom edge opens the full index as a sheet."],
    ["no-nav", "em", "No navigation. The page is short enough, or its links live in the text."],
    ["footer-is-nav", "em", "Navigation is a large, complete footer. The top carries only the name."],
    ["sticky-action", "ic", "The single action stays at the thumb and changes wording with the section."],
    ["section-title-bar", "ei", "The bar shows where you are, as text, and tapping it lists the rest."],
    ["next-link", "ec", "Each section ends with a large link to the next one, like turning a page."]
  ]
};

const AVOID = 3; // deals to look back on
const store = ".axiom/deals.jsonl";
const past = !args["no-history"] && !args.seed && existsSync(store)
  ? readFileSync(store, "utf8").trim().split("\n").filter(Boolean).slice(-AVOID).flatMap(line => JSON.parse(line).cards) : [];

const seed = args.seed ? Number(args.seed) : randomInt(1, 2 ** 31);
if (!Number.isInteger(seed)) { console.error("--seed must be a whole number"); process.exit(2); }
let state = seed;
const random = () => { // mulberry32
  state = (state + 0x6d2b79f5) | 0;
  let t = Math.imul(state ^ (state >>> 15), 1 | state);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32;
};
const shuffle = list => { const a = [...list]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

const hands = [{}, {}, {}];
for (const [axis, cards] of Object.entries(DECK)) {
  const fits = shuffle(cards.filter(card => card[1].includes(register[0])));
  // Recently dealt cards go to the bottom rather than out, so three always remain.
  const order = [...fits.filter(c => !past.includes(`${axis}:${c[0]}`)), ...fits.filter(c => past.includes(`${axis}:${c[0]}`))];
  hands.forEach((hand, i) => { hand[axis] = order[i % order.length]; });
}

if (!args["no-history"] && !args.seed) {
  mkdirSync(".axiom", { recursive: true });
  appendFileSync(store, `${JSON.stringify({ seed, register, cards: hands.flatMap(h => Object.entries(h).map(([axis, c]) => `${axis}:${c[0]}`)) })}\n`);
}
if (args.json) console.log(JSON.stringify({ seed, register, hands: hands.map(h => Object.fromEntries(Object.entries(h).map(([k, c]) => [k, { id: c[0], text: c[2] }]))) }, null, 2));
else {
  console.log(`Deal ${seed} (${register})`);
  hands.forEach((hand, i) => {
    console.log(`\nHAND ${"ABC"[i]}`);
    for (const [axis, card] of Object.entries(hand)) console.log(`  ${axis.padEnd(12)} ${card[0]}: ${card[2]}`);
  });
  console.log("\nNo photographs? A material that needs them does not count as your one swap. Do not draw a photograph by code (directions.md, \"Images\").");
}
