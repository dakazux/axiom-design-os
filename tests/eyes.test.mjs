// The gate must not open on the builder's own word.
import { test } from "node:test";
import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { after } from "node:test";

const A = resolve(".agents/skills/axiom/scripts"), base = mkdtempSync(join(tmpdir(), "axiom-eyes-")); let n = 0;
after(() => rmSync(base, { recursive: true, force: true }));
const fresh = () => { const dir = join(base, String(n++)); mkdirSync(dir); return dir; };
const put = (dir, file, text) => { mkdirSync(dirname(join(dir, file)), { recursive: true }); writeFileSync(join(dir, file), text); };
const eyes = (dir, ...a) => new Promise(done => execFile(process.execPath, [join(A, "eyes.mjs"), ...a], { cwd: dir }, (e, out, err) => done({ code: e?.code ?? 0, out: out + err })));
/** What the outside person is given. The builder's screen only names the file. */
const ask = (dir, name) => readFileSync(join(dir, `.axiom/ask-${name}.txt`), "utf8");
const reviewed = async dir => { await eyes(dir, "review", "p.html"); return ask(dir, "review").match(/"version": "(\w+)"/)[1]; };
const html = (ground, words) => `<!doctype html><html lang="en"><meta name="viewport" content="width=device-width"><title>T</title><body style="margin:0;background:${ground}"><h1>${words}</h1>`;
const names = ["idea", "type", "composition", "colour", "rhythm", "detail", "copy", "use"];
const good = version => ({ by: "fresh agent, first look", page: "p.html", version, friend: "The pots glow while you scroll", machine_made: "no", because: "", desktop: "Holds, a little empty on the right", scores: Object.fromEntries(names.map(k => [k, { score: ["idea", "type", "use"].includes(k) ? 2 : 1, why: "seen on the first phone screen" }])), weakest: [1, 2, 3].map(i => ({ place: `part ${i}`, evidence: "13px grey", consequence: "read last", change: "22px ink" })) });

const walks = { again: "The receipt follows the second choice", skip: "The form asks for the size first", undo: "A second tap takes it back", return: "Reload keeps the shelf and the name", clumsy: "A double tap picks it once", odd: "A long note wraps inside the receipt", choices: "Both sizes agree with the list", facts: "Two prices, the same in both places" };
const tried = findings => ({ by: "fresh agent, first look", page: "p.html", version: "x", task: "Booked a shelf, the receipt came", walks, findings });
const wrong = { severity: "wrong", where: "receipt", steps: "book large, go back, book small", got: "The receipt still says large", expected: "small" }, rough = { ...wrong, severity: "rough", got: "The list jumps a little" };
/** A folder where everybody has looked and nobody had anything against it. */
const settled = () => {
  const dir = fresh(); put(dir, "p.html", `${html("#fff", "Hi")}<button>Book</button><link rel="stylesheet" href="p.css">`); put(dir, "p.css", "h1{color:red}"); put(dir, ".axiom/shots/mobile-first-screen.png", "x"); put(dir, ".axiom/shots/sheet-phone.png", "x");
  put(dir, ".axiom/openings.json", JSON.stringify({ shots: { left: "a", right: "b" }, chosen: "left", by: "fresh agent", why: "It asks my question" }));
  put(dir, ".axiom/behaviour.json", JSON.stringify(tried([])));
  return dir;
};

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
  const dir = settled(), start = await eyes(dir, "review", "p.html"), task = ask(dir, "review"), version = task.match(/"version": "(\w+)"/)[1];
  assert.match(start.out, /Open \S+ask-review\.txt and do exactly/); assert.doesNotMatch(start.out, /machine_made/, "the task stays in its file");
  for (const line of [/sheet-phone\.png/, /mobile-first-screen\.png/, /look\.mjs \S+p\.html --out \S+look-review\.png/, /leave the code closed/]) assert.match(task, line);
  const verdict = async change => { const r = good(version); change?.(r); put(dir, ".axiom/review.json", JSON.stringify(r)); return eyes(dir, "check", "p.html"); };
  const pass = await verdict(); assert.equal(pass.code, 0, pass.out); assert.match(pass.out, /0 warnings/);
  const written = await verdict(r => { for (const k of names) r.scores[k].score = String(r.scores[k].score); }); assert.equal(written.code, 0, "\"2\" is a score too: " + written.out);
  assert.match((await verdict(r => { r.scores.copy.score = "0, 1 or 2"; })).out, /no score with a reason for copy/);
  for (const [change, line] of [
    [r => { r.scores.type.score = 1; for (const k of names) if (k !== "type") r.scores[k].score = 2; }, /type 1 of 2/],
    [r => { r.by = "the builder"; }, /does not review it/], [r => { r.machine_made = "no | a little | yes"; }, /looks machine-made, no \| a little/],
    [r => { r.scores.copy.why = ""; }, /no score with a reason for copy/], [r => { r.scores.idea.why = "Could this page belong to anyone else?"; }, /no score with a reason for idea/], [r => { r.scores.rhythm.score = 0; }, /0 for rhythm/],
    [r => { r.weakest.pop(); }, /2 of 3 weak places/], [r => { r.friend = ""; }, /worth telling/], [r => { for (const k of names) if (!["idea", "type"].includes(k)) r.scores[k].score = 1; r.scores.idea.score = 2; r.desktop = ""; }, /desktop page was not judged/]
  ]) { const r = await verdict(change); assert.equal(r.code, 1, String(line)); assert.match(r.out, line); }
  await verdict(); put(dir, "p.css", "h1{color:blue}");
  const stale = await eyes(dir, "check", "p.html"); assert.equal(stale.code, 0); assert.match(stale.out, /changed after it/); assert.doesNotMatch(stale.out, /ask again/, "a passing review does not invite another round");
});

test("one voice does not decide: two people have to name the same thing", async () => {
  const dir = settled(), version = await reviewed(dir), doubt = { ...good(version), machine_made: "a little", because: "stencil and hazard stripes" };
  put(dir, ".axiom/review.json", JSON.stringify(good(version))); assert.match((await eyes(dir, "second", "p.html")).out, /Not needed/);
  put(dir, ".axiom/review.json", JSON.stringify({ ...doubt, friend: "" })); const other = await eyes(dir, "second", "p.html"); assert.equal(other.code, 1); assert.match(other.out, /other reasons first/);
  put(dir, ".axiom/review.json", JSON.stringify(doubt));
  const alone = await eyes(dir, "check", "p.html"); assert.equal(alone.code, 1); assert.match(alone.out, /one person calls it machine-made, a little: "stencil[\s\S]*eyes\.mjs second/);
  const round = await eyes(dir, "review", "p.html"); assert.equal(round.code, 1); assert.match(round.out, /not a new round/);
  const start = await eyes(dir, "second", "p.html"), task = ask(dir, "second"); assert.equal(start.code, 0); assert.match(task, /sheet-phone\.png/); assert.doesNotMatch(start.out + task, /stencil|hazard/, "the second person must not hear the first");
  assert.match(task, /Say in one line, before you go on[\s\S]*Only now open \S+ask-second-last\.txt/); assert.match(ask(dir, "second-last"), /stencil and hazard stripes/, "the first remark comes last");
  const answer = async (said, because, same) => { put(dir, ".axiom/second.json", JSON.stringify({ by: "another fresh agent", page: "p.html", version, first_look: "a kiln", machine_made: said, because, same })); return eyes(dir, "check", "p.html"); };
  const split = await answer("no", "nobody would draw a kiln like this"); assert.equal(split.code, 0, split.out); assert.match(split.out, /WARN {2}review: one of two[\s\S]*stencil/);
  const apart = await answer("a little", "the drawn clay pots", "no"); assert.equal(apart.code, 0, apart.out); assert.match(apart.out, /WARN {2}review: two people[\s\S]*stencil[\s\S]*clay pots/, "two different things are one voice each");
  put(dir, ".axiom/review.json", JSON.stringify({ ...doubt, machine_made: "yes" })); assert.equal((await answer("yes", "the drawn clay pots", "no")).code, 1, "two plain yes need no common reason"); put(dir, ".axiom/review.json", JSON.stringify(doubt));
  const both = await answer("a little", "the same stripes again", "yes"); assert.equal(both.code, 1); assert.match(both.out, /two of two[\s\S]*stencil[\s\S]*same stripes/);
  assert.match((await eyes(dir, "second", "p.html")).out, /Two people have answered/);
  put(dir, ".axiom/second.json", JSON.stringify({ by: "myself", machine_made: "no", because: "I like it" })); assert.equal((await eyes(dir, "check", "p.html")).code, 1, "the builder is not the second person");
});

test("a passing review is the last one, three rounds are the end", async () => {
  const dir = settled(), version = await reviewed(dir), weak = r => ({ ...r, scores: { ...r.scores, idea: { score: 1, why: "seen on many other pages" } } });
  put(dir, ".axiom/review.json", JSON.stringify(good(version)));
  const stop = await eyes(dir, "review", "p.html"); assert.equal(stop.code, 1); assert.match(stop.out, /stop here/); assert.ok(existsSync(join(dir, ".axiom/review.json")), "the good review stays");
  assert.equal((await eyes(dir, "review", "p.html", "--again", "The main task is a different one now")).code, 0); assert.deepEqual(readdirSync(join(dir, ".axiom/reviews")), ["round-1.json"]);
  put(dir, ".axiom/review.json", JSON.stringify(weak(good(version)))); assert.equal((await eyes(dir, "review", "p.html")).code, 0, "a failed review may be repeated");
  put(dir, ".axiom/review.json", JSON.stringify(weak(good(version)))); assert.match((await eyes(dir, "check", "p.html")).out, /3 rounds are enough/);
});

test("behaviour: every walk is told, everything false gets an answer", async () => {
  const dir = settled(), version = await reviewed(dir); put(dir, ".axiom/review.json", JSON.stringify(good(version)));
  const say = async r => { put(dir, ".axiom/behaviour.json", JSON.stringify(r)); return eyes(dir, "check", "p.html"); };
  const once = await eyes(dir, "behaviour", "p.html"); assert.equal(once.code, 1); assert.match(once.out, /Asked once/);
  assert.match((await say({ ...tried([]), walks: { ...walks, odd: "", facts: "no", undo: "what happened, or why it does not apply" } })).out, /not walked: undo, odd, facts/, "the form's own words are not an answer");
  assert.match((await say({ ...tried([]), by: "the builder" })).out, /does not try it out/);
  assert.equal((await say(tried([rough]))).code, 0, "a rough edge may stay");
  const open = await say(tried([rough, wrong, { ...wrong, got: "The price is an old one" }])); assert.equal(open.code, 1); assert.match(open.out, /2 of 2 wrong things without an answer, first 2, "The receipt still says large"/);
  assert.equal((await eyes(dir, "answer", "2", "--fixed", "done")).code, 2, "say what changed");
  assert.match((await eyes(dir, "answer", "2", "--fixed", "The receipt is written again on every change; booked large, then small")).out, /3 {2}"The price/);
  assert.match((await eyes(dir, "answer", "3", "--kept", "The client sends new prices before the launch")).out, /Every wrong thing has an answer/);
  const done = await eyes(dir, "check", "p.html"); assert.equal(done.code, 0, done.out); assert.match(done.out, /WARN {2}behaviour: 3 stays, "The price is an old one"/, "what stays is told to the user");
});

test("behaviour: the task names the walks, a page of text and links needs none", async () => {
  const dir = fresh(); put(dir, "p.html", `${html("#fff", "Kiln")}<label>Size <input></label><button>Book</button>`); put(dir, "t.html", `${html("#fff", "Kiln")}<p>Fired on Mondays. <a href="#a">Map</a></p>`);
  const start = await eyes(dir, "behaviour", "p.html"); assert.equal(start.code, 0, start.out); const task = ask(dir, "behaviour"); for (const w of Object.keys(walks)) assert.match(task, new RegExp(`^ {3}${w} `, "m")); assert.match(task, /look\.mjs/); assert.match(task, /look-behaviour\.png/);
  assert.match((await eyes(dir, "behaviour", "t.html")).out, /Only text and links/); assert.doesNotMatch((await eyes(dir, "check", "t.html")).out, /behaviour/);
  put(dir, "t.html", `${html("#fff", "Kiln")}<button>Book</button>`); assert.match((await eyes(dir, "check", "t.html")).out, /page changed since/);
});

test("nothing there: says what is missing", async () => {
  const r = await eyes(fresh(), "check"); assert.equal(r.code, 1); assert.match(r.out, /openings:[\s\S]*review:[\s\S]*behaviour:/);
});

test("the form asks what the guide asks", async () => {
  const { SCORES } = await import("../.agents/skills/axiom/scripts/eyes.mjs"), guide = readFileSync(resolve(".agents/skills/axiom/references/critique.md"), "utf8");
  for (const [name, question] of Object.entries(SCORES)) assert.ok(guide.includes(`| ${name[0].toUpperCase()}${name.slice(1)} | ${question} |`), name);
});
