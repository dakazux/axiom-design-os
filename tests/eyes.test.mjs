// The gate must not open on the builder's own word.
import { test } from "node:test";
import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { after } from "node:test";

const A = resolve(".agents/skills/axiom/scripts"), base = mkdtempSync(join(tmpdir(), "axiom-eyes-")); let n = 0;
after(() => rmSync(base, { recursive: true, force: true }));
const fresh = () => { const dir = join(base, String(n++)); mkdirSync(dir); return dir; };
const put = (dir, file, text) => { mkdirSync(dirname(join(dir, file)), { recursive: true }); writeFileSync(join(dir, file), text); };
const eyes = (dir, ...a) => new Promise(done => execFile(process.execPath, [join(A, "eyes.mjs"), ...a], { cwd: dir }, (e, out, err) => done({ code: e?.code ?? 0, out: out + err })));
const html = (ground, words) => `<!doctype html><html lang="en"><meta name="viewport" content="width=device-width"><title>T</title><body style="margin:0;background:${ground}"><h1>${words}</h1>`;
const names = ["idea", "type", "composition", "colour", "rhythm", "detail", "copy", "use"];
const good = version => ({ by: "fresh agent, first look", page: "p.html", version, friend: "The pots glow while you scroll", machine_made: "no", because: "", desktop: "Holds, a little empty on the right", scores: Object.fromEntries(names.map(k => [k, { score: ["idea", "type", "use"].includes(k) ? 2 : 1, why: "seen on the first phone screen" }])), weakest: [1, 2, 3].map(i => ({ place: `part ${i}`, evidence: "13px grey", consequence: "read last", change: "22px ink" })) });

test("two openings: random sides, one answer twice is refused, the builder does not choose", async () => {
  const dir = fresh(); put(dir, "a.html", html("#fff", "Will it fit?")); put(dir, "b.html", html("#123", "Eighteen fifteen")); put(dir, "c.html", html("#fefefe", "Will it fit now?"));
  const same = await eyes(dir, "openings", "a.html", "c.html", "--question", "Does it fit?"); assert.equal(same.code, 1); assert.match(same.out, /one opening twice/);
  const pair = await eyes(dir, "openings", "a.html", "b.html", "--question", "Does it fit?"); assert.equal(pair.code, 0, pair.out); assert.match(pair.out, /Does it fit\?/); assert.doesNotMatch(pair.out, /a\.html|b\.html/, "the task must not give the files away");
  assert.equal((await eyes(dir, "chose", "left", "--by", "myself", "--why", "I like this one much more")).code, 1);
  assert.equal((await eyes(dir, "chose", "left", "--by", "fresh agent", "--why", "good")).code, 1);
  const done = await eyes(dir, "chose", "right", "--by", "fresh agent", "--why", "The time fills the screen"), side = JSON.parse(readFileSync(join(dir, ".axiom/openings.json"), "utf8")).shots.right;
  assert.equal(done.code, 0); assert.ok(done.out.includes(side));
});

test("review: a weak idea, a kind sum, a machine look or a missing reason keep it closed", async () => {
  const dir = fresh(); put(dir, "p.html", `${html("#fff", "Hi")}<link rel="stylesheet" href="p.css">`); put(dir, "p.css", "h1{color:red}"); put(dir, ".axiom/shots/mobile-first-screen.png", "x");
  put(dir, ".axiom/openings.json", JSON.stringify({ shots: { left: "a", right: "b" }, chosen: "left", by: "fresh agent", why: "It asks my question" }));
  const task = await eyes(dir, "review", "p.html"), version = task.out.match(/"version": "(\w+)"/)[1];
  assert.match(task.out, /mobile-first-screen\.png/);
  const verdict = async change => { const r = good(version); change?.(r); put(dir, ".axiom/review.json", JSON.stringify(r)); return eyes(dir, "check", "p.html"); };
  const pass = await verdict(); assert.equal(pass.code, 0, pass.out); assert.match(pass.out, /0 warnings/);
  const written = await verdict(r => { for (const k of names) r.scores[k].score = String(r.scores[k].score); }); assert.equal(written.code, 0, "\"2\" is a score too: " + written.out);
  assert.match((await verdict(r => { r.scores.copy.score = "0, 1 or 2"; })).out, /no score with a reason for copy/);
  for (const [change, line] of [
    [r => { r.scores.type.score = 1; for (const k of names) if (k !== "type") r.scores[k].score = 2; }, /type 1 of 2/],
    [r => { r.by = "the builder"; }, /does not review it/], [r => { r.machine_made = "a little"; r.because = "stencil and hazard stripes"; }, /a little: "stencil/],
    [r => { r.scores.copy.why = ""; }, /no score with a reason for copy/], [r => { r.scores.rhythm.score = 0; }, /0 for rhythm/],
    [r => { r.weakest.pop(); }, /2 of 3 weak places/], [r => { r.friend = ""; }, /worth telling/], [r => { for (const k of names) if (!["idea", "type"].includes(k)) r.scores[k].score = 1; r.scores.idea.score = 2; r.desktop = ""; }, /desktop page was not judged/]
  ]) { const r = await verdict(change); assert.equal(r.code, 1, String(line)); assert.match(r.out, line); }
  await verdict(); put(dir, "p.css", "h1{color:blue}");
  const stale = await eyes(dir, "check", "p.html"); assert.equal(stale.code, 0); assert.match(stale.out, /changed after it/);
  for (let i = 0; i < 2; i++) { await verdict(r => { r.scores.idea.score = 1; }); assert.equal((await eyes(dir, "review", "p.html")).code, 0); }
  assert.match((await verdict(r => { r.scores.idea.score = 1; })).out, /3 rounds are enough/);
});

test("nothing there: says what is missing", async () => {
  const r = await eyes(fresh(), "check"); assert.equal(r.code, 1); assert.match(r.out, /openings:[\s\S]*review:/);
});
