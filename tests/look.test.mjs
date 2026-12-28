// look.mjs uses a page with a finger, says what changed, and lets nothing leave the page.
import { test } from "node:test";
import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

const LOOK = resolve(".agents/skills/axiom/scripts/look.mjs"), tmp = mkdtempSync(join(tmpdir(), "axiom-look-"));
const look = (...args) => new Promise(done => execFile(process.execPath, [LOOK, ...args], { cwd: tmp }, (error, stdout, stderr) => done({ code: error?.code ?? 0, out: stdout + stderr })));
const orders = [], shop = createServer((q, r) => { orders.push(q.method); r.end(); });
await new Promise(done => shop.listen(0, "127.0.0.1", done));
test.after(() => shop.close());

const file = join(tmp, "page.html");
writeFileSync(file, `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Kiln</title>
<style>body{font:18px/1.5 Georgia,serif;margin:20px}button,a,input{font-size:18px;min-height:44px}</style>
<h1>A shelf in the kiln</h1><button onclick="note.textContent='Kept for you until Friday'">Reserve</button><p id="note"></p>
<label>Name <input name="n"></label>
<button onclick="navigator.clipboard.writeText('Hello '+document.querySelector('input').value)">Copy</button>
<p><a href="mailto:kiln@studio.invalid?subject=Shelf">Write to us</a></p>
<button onclick="fetch('http://127.0.0.1:${shop.address().port}/order',{method:'POST',mode:'no-cors',body:'one shelf'}).catch(()=>{})">Send</button>
<div style="height:1600px"></div><p>The end of the page</p>`);
const run = (name, fn) => test(name, { concurrency: true }, fn);

run("every step says what came, what was copied and where the page wanted to go", async () => {
  const r = await look(file, "--do", "tap Reserve; fill Name = Ada; tap Copy; copied; tap Write to us; swipe up 400; shot", "--out", "walk.png");
  assert.equal(r.code, 0, r.out);
  assert.match(r.out, /1 {2}tap Reserve\n +\+ Kept for you until Friday/);
  assert.match(r.out, /copied: "Hello Ada"/);
  assert.match(r.out, /wanted to open mailto:kiln@studio\.invalid/);
  assert.match(r.out, /scrolled 0 to \d{2,}/);
  assert.match(r.out, /picture: walk\.png {2}\(1 frames\)/);
  assert.ok(statSync(join(tmp, "walk.png")).size > 4000);
});

run("an order to another server is reported, not sent", async () => {
  const r = await look(file, "--do", "tap Send; wait 300", "--out", "send.png");
  assert.match(r.out, /blocked POST to 127\.0\.0\.1:\d+/);
  assert.deepEqual(orders, []);
});

run("a control that is not there: says what is, stops, exits 1; a wrong word exits 2", async () => {
  const r = await look(file, "--do", "tap Reserve; tap Pay now; tap Copy", "--out", "lost.png");
  assert.equal(r.code, 1);
  assert.match(r.out, /NOT DONE {2}"Pay now" is not there\. There is: button "Reserve"/);
  assert.doesNotMatch(r.out, /tap Copy\n/);
  assert.ok(existsSync(join(tmp, "lost.png")));
  assert.equal((await look(file, "--do", "poke Reserve")).code, 2);
});

run("without steps it lists what can be touched", async () => {
  const r = await look(file, "--out", "first.png");
  assert.equal(r.code, 0);
  for (const line of ['button "Reserve"', 'link "Write to us"', "Name"]) assert.ok(r.out.includes(line), line);
});

const shelf = join(tmp, "shelf.html");
writeFileSync(shelf, `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Shelf</title>
<style>body{font:18px/1.5 Georgia,serif;margin:20px}button,input{font-size:18px;min-height:44px}</style>
<p id="state">Choose a size</p><label><input type="radio" name="k" value="big">Big</label>
<div id="box"><button onclick="setTimeout(()=>{box.innerHTML='<button>Buy now</button>'},20)">Look</button></div>
<button onclick="m.focus()">Write</button><label>Message <input id="m"></label><p id="day"></p>
<script>document.addEventListener("change",()=>state.textContent="Big it is");day.textContent="Kept until "+new Date(Date.now()+864e5).toISOString().slice(0,10)</script>`);

run("leaving, a double tap, another day: what a script of one's own was needed for", async () => {
  const day = n => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10), r = await look(shelf, "--do", "tap Big; leave; double Look after 90; tap Write; text; later 30; reload", "--out", "none");
  assert.equal(r.code, 0, r.out);
  assert.match(r.out, /2 {2}leave\n[\s\S]*?\+ Choose a size/, "the tick comes back, the words do not");
  assert.match(r.out, /the second tap hit button "Buy now"/);
  assert.match(r.out, /the keyboard is on input "Message"/);
  assert.ok([day(30), day(29)].some(d => r.out.includes(`the clock says ${d}`)) && [day(31), day(30)].some(d => r.out.includes(`Kept until ${d}`)), r.out);
  assert.doesNotMatch(r.out, /picture:/); assert.ok(!existsSync(join(tmp, "none")));
});

run("a picture that cannot be written is said before the walk, not after it", async () => {
  const r = await look(shelf, "--do", "tap Big", "--out", "page.html/look.png"); assert.equal(r.code, 2); assert.match(r.out, /Cannot write[\s\S]*--out none/); assert.doesNotMatch(r.out, /tap Big/);
});

run("a finger takes the button it can reach, not the skip link with the same words", async () => {
  const page = join(tmp, "skip.html");
  writeFileSync(page, `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Skip</title>
<style>body{font:18px/1.5 Georgia,serif;margin:20px}.skip{position:absolute;left:-999px}label{display:block;padding:12px}label input{position:absolute;opacity:0;width:1px;height:1px}</style>
<a class="skip" href="#s" onclick="note.textContent='Skipped'">Which size?</a><p><a href="#s" onclick="note.textContent='Asked'">Which size?</a></p><a class="skip" href="#s" onclick="note.textContent='Parked'">Straight to the form</a><p id="note">Quiet</p>
<div id="s"><label><input type="radio" name="k" value="1">Big</label><label><input type="radio" name="k" value="2">Small</label></div>`);
  const r = await look(page, "--do", "tap Which size?; tap Small; tap Straight to the form", "--out", "none");
  assert.match(r.out, /1 {2}tap Which size\?\n +\+ Asked/); assert.match(r.out, /\+ \[on: Small\]/); assert.match(r.out, /3 {2}tap Straight to the form\n(?! +NOT DONE)/, "one that stands alone is still found");
});

run("a bar over the button: the finger scrolls on; something that never moves away is named", async () => {
  const page = join(tmp, "bar.html");
  writeFileSync(page, `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Bar</title>
<style>body{font:18px/1.5 Georgia,serif;margin:20px}button{min-height:44px}.bar{position:fixed;left:0;right:0;bottom:0;height:120px;background:#ddd}.veil{position:absolute;inset:0}</style>
<div style="height:940px"></div><button onclick="note.textContent='Kept'">Keep it</button><p id="note"></p><div style="height:900px"></div>
<div style="position:relative"><button>Buried</button><div class="veil" role="button" aria-label="Veil"></div></div><div style="height:600px"></div><div class="bar"><button onclick="note.textContent='The bar'">Order</button></div>`);
  const r = await look(page, "--do", "scroll 390; tap Keep it; tap Buried", "--out", "none");
  assert.match(r.out, /2 {2}tap Keep it\n +\+ Kept/); assert.match(r.out, /"Buried" lies under div "Veil"/);
});

run("zoom enlarges text written in px too, as a phone does, and leaves the boxes alone", async () => {
  const page = join(tmp, "larger.html");
  writeFileSync(page, `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Larger</title>
<style>p{font:18px/1.5 Georgia,serif;width:200px;white-space:nowrap}</style><p>A price: 9.500 TL</p><button onclick="note.textContent=document.querySelector('p').scrollWidth>200?'cut off':'fits';note2.textContent='box '+document.querySelector('p').clientWidth">Measure</button><p id="note"></p><p id="note2"></p>`);
  const [as, larger] = await Promise.all(["tap Measure", "zoom 200; tap Measure"].map(steps => look(page, "--do", steps, "--out", "none")));
  assert.match(as.out, /\+ fits\n +\+ box 200/); assert.match(larger.out, /\+ cut off\n +\+ box 200/);
});

run("the lines in states.md: a stray second tap does nothing, a stepper, a tick and a key still work", async () => {
  const guard = readFileSync(resolve(".agents/skills/axiom/references/states.md"), "utf8").match(/```js\n([\s\S]*?)```/)[1];
  const html = script => `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Taps</title><script>${script}</script>
<style>body{font:18px/1.5 Georgia,serif;margin:20px}button{display:block;min-height:44px}</style>
<p id="note">Nothing yet</p><div id="open"><button onclick="this.parentNode.hidden=true;list.hidden=false">Close</button></div>
<div id="list" hidden><button onclick="note.textContent='Bought the big one'">Big knife</button></div>
<button onclick="count.textContent='Pieces: '+ ++n">More</button><p id="count"></p><label><input type="checkbox" onchange="said.textContent='Gift: '+this.checked"> As a gift</label><p id="said"></p><script>let n=0</script>`;
  const [bare, kept] = [join(tmp, "taps.html"), join(tmp, "taps-kept.html")]; writeFileSync(bare, html("")); writeFileSync(kept, html(guard));
  const [without, with_, rest] = await Promise.all([look(bare, "--do", "double Close after 200", "--out", "none"), look(kept, "--do", "double Close after 200; wait 600; tap Big knife", "--out", "none"),
    look(kept, "--do", "double More after 120; wait 600; tap As a gift; wait 600; tap More; key Enter", "--out", "none")]);
  assert.match(without.out, /1 {2}double Close[^]*Bought the big one/, "the fault is real");
  assert.doesNotMatch(with_.out.split("2  wait")[0], /Bought/); assert.match(with_.out.split("3  tap")[1], /Bought the big one/, "later it can be bought");
  assert.match(rest.out, /Pieces: 2/); assert.match(rest.out, /Gift: true/); assert.match(rest.out, /Pieces: 4/);
});
