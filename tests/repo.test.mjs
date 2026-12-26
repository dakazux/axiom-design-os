// This repository is public: nothing personal, nothing stale, nothing dangling.
import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";

const files = execFileSync("git", ["ls-files", "-co", "--exclude-standard"], { encoding: "utf8" }).split("\n").filter(f => f && existsSync(f));
const texts = files.filter(f => !/\.(png|jpe?g|webp|woff2?)$/.test(f) && f !== "package-lock.json").map(f => [f, readFileSync(f, "utf8")]);

test("no personal data or secrets in published files", () => {
  const rules = {
    "e-mail address": /[\w.+-]+@[\w-]+\.(com|net|org|io|dev|app|tr)\b/i,
    "home folder": /(\/Users\/|\/home\/|[A-Z]:\\Users\\)[\w.-]+/,
    "session link": /claude\.ai\/code\/session/,
    "key or token": /\b(ghp_|github_pat_|sk-[a-z]|AKIA|xox[bp]-)[\w-]{8,}|BEGIN [A-Z ]*PRIVATE KEY/
  };
  for (const [file, text] of texts) for (const [what, rule] of Object.entries(rules)) {
    const found = text.match(rule);
    assert.ok(!found, `${what} in ${file}: ${found?.[0]}`);
  }
});

test("private project state is not tracked", () => {
  assert.deepEqual(files.filter(f => /^\.axiom\/|(^|\/)\.env/.test(f)), []);
});

test("copies match the source", () => {
  execFileSync(process.execPath, ["scripts/sync-skills.mjs", "--check"]);
});

test("skill names match their folders and every referenced file exists", () => {
  for (const [file, text] of texts.filter(([f]) => f.startsWith(".agents/skills/") && f.endsWith(".md"))) {
    const skill = file.split("/").slice(0, 3).join("/");
    if (file.endsWith("SKILL.md")) {
      assert.equal(text.match(/^name: (.+)$/m)[1], file.split("/")[2]);
      assert.ok(text.match(/^description: (.+)$/m)[1].length <= 1024);
    }
    for (const [, path] of text.matchAll(/`(?:\$AXIOM\/|node )?((?:references|scripts|effects)\/[\w./-]+\.(?:md|mjs|html))/g)) {
      assert.ok(existsSync(join(skill, path)) || existsSync(join(dirname(file), path)), `${file} names ${path}`);
    }
  }
});
