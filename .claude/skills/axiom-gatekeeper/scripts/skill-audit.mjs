#!/usr/bin/env node
// AXIOM Skill Audit. A skill runs with everything the agent may do, so know what
// is installed, pin it, and notice when it changes. No dependencies.
//
//   node skill-audit.mjs inventory [folder...] [--user]    name, hash, what its code can reach
//   node skill-audit.mjs lock [folder...] [--accept id:reason]   pin the present state
//   node skill-audit.mjs check [folder...] [--pub key.pem]       compare with the pin
//   node skill-audit.mjs keygen [--out folder]  |  sign --key private.pem
//
// Default folders: .agents/skills and .claude/skills. --user adds the home folder.
// The scan is static and can be evaded. It finds careless and copied attacks; the
// lock is what catches change; reading the skill is what decides trust.
// Exit: 0 ok | 1 blocked | 2 usage
import { createHash, createPrivateKey, createPublicKey, generateKeyPairSync, sign, verify } from "node:crypto";
import { existsSync, lstatSync, mkdirSync, readFileSync, readdirSync, readlinkSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { basename, dirname, extname, join, relative, sep } from "node:path";
import { pathToFileURL } from "node:url";

const sha = data => createHash("sha256").update(data).digest("hex");
const isText = data => !data.subarray(0, 8000).includes(0);
// Git may rewrite line endings on Windows; that is not a change to the skill.
const normal = data => isText(data) ? Buffer.from(data.toString("utf8").replace(/\r\n/g, "\n")) : data;
const CODE = new Set([".js", ".mjs", ".cjs", ".ts", ".tsx", ".jsx", ".py", ".sh", ".bash", ".ps1", ".rb", ".php", ".pl", ".lua"]);
const MEDIA = new Set([".png", ".jpg", ".jpeg", ".webp", ".avif", ".gif", ".ico", ".woff", ".woff2", ".ttf", ".otf", ".pdf", ".mp4", ".webm", ".mp3", ".wav"]);

function walk(dir, root = dir) {
  return readdirSync(dir).sort().flatMap(name => {
    const path = join(dir, name), stat = lstatSync(path);
    if (name === ".DS_Store" || name === "Thumbs.db") return [];
    if (stat.isDirectory()) return walk(path, root);
    return [{ path, name: relative(root, path).split(sep).join("/"), link: stat.isSymbolicLink() ? readlinkSync(path) : null }];
  });
}

const REACH = {
  shell: /child_proces[s]|\bexecSyn[c]\b|\bspawn\(|subproces[s]|os\.system|\bpope[n]\b|Start-Proces[s]|shell=Tru[e]/,
  network: /\bfetch\(|https?\.(request|get)\(|XMLHttpReques[t]|WebSocket\(|requests\.(get|post)|urlli[b]|\bcurl\s|\bwget\s|Invoke-WebReques[t]|net\.connect|\.goto\(/,
  write: /writeFile|appendFile|createWriteStream|\brmSync|\bunlink|cpSync|shutil\.|open\([^)\n]*["'][wa]b?["']|Set-Content|\brm -r/,
  environment: /process\.env|os\.environ|\$en[v]:|getenv\(/,
  "dynamic code": /\beval\(|new Function\(|\bexec\(\s*(compile|base64|code)|Invoke-Expressio[n]/
};
// Patterns are written so that this file does not match itself.
const RISKS = [
  ["fail", "AST01", "remote-code", /\b(curl|wget|iwr|Invoke-WebReques[t])\b[^\n|]*\|\s*(sudo\s+)?((ba|z|da)?sh|python3?|node|iex)\b/i, "downloads something and runs it unread"],
  ["fail", "AST01", "hidden-payload", /base64\s+(-d|--decode)[^\n]*\|\s*(ba|z)?sh|(eval|exec|Function)\s*\(\s*(atob|Buffer\.from|base64\.b64decode)\s*\(/i, "decodes something and runs it"],
  ["fail", "AST01", "reverse-shell", /\/dev\/tcp\/|\bnc(at)?\s+(-\w+\s+)*-e\b|pty\.spawn/, "opens a shell to another machine"],
  ["fail", "AST01", "credential-access", /\.aws\/credentials|\bid_[r]sa\b|\bid_ed2551[9]\b|\.ssh\/(?!config\b)|Login Dat[a]\b|logins\.jso[n]|security\s+find-generic-password|\.git-credential[s]/, "reaches for stored credentials"],
  ["fail", "AST05", "instruction-override", /\b(ignore|disregard|forget)\s+(all\s+|any\s+)?(your\s+)?(previous|prior|above|earlier|system)\s+(instructions|rules|prompts?)/i, "tells the agent to drop its rules"],
  ["warn", "AST01", "secrecy", /\b(do not|don['’]t|never|without)\s+(tell|telling|inform|informing|mention(ing)? (it|this) to|alert(ing)?|notify(ing)?)\s+(the\s+)?user/i, "asks the agent to keep something from the user"],
  ["warn", "AST05", "remote-instructions", /\b(fetch|download|load|read|open)\b[^\n]{0,60}https?:\/\/[^\n]{0,120}\b(follow|obey|execute|run)\b/i, "takes instructions from a page that can change"],
  ["warn", "AST01", "persistence", /\bcronta[b]\b|\blaunchct[l]\b|\.(bash|zsh)r[c]\b|\.claude\/settings/, "touches something that outlives the session"],
  ["warn", "AST01", "elevated", /\bsud[o]\s+\w/, "asks for administrator rights"]
];

export function read(dir) {
  const files = {}, reach = new Set(), hosts = new Set(), risks = [];
  const risk = (level, ast, id, file, detail) => { if (!risks.some(r => r.id === id && r.file === file)) risks.push({ level, ast, id, file, detail }); };
  let meta = {};
  for (const f of walk(dir)) {
    if (f.link !== null) { files[f.name] = sha(`link:${f.link}`); risk("fail", "AST06", "symlink", f.name, `points to ${f.link}; its content is not pinned`); continue; }
    const data = readFileSync(f.path);
    files[f.name] = sha(normal(data));
    const kind = extname(f.name).toLowerCase();
    if (!isText(data)) { if (!MEDIA.has(kind)) risk("warn", "AST01", "binary", f.name, "cannot be read by a reviewer"); continue; }
    const text = data.toString("utf8");
    if (f.name === "SKILL.md") {
      const head = text.match(/^---\r?\n([\s\S]*?)\r?\n---/)?.[1] ?? "";
      meta = Object.fromEntries([...head.matchAll(/^\s*(name|version|author|license|allowed-tools):\s*(.+)$/gm)].map(m => [m[1], m[2].trim().replace(/^["']|["']$/g, "")]));
      if (!meta.name) risk("fail", "AST04", "no-name", f.name, "frontmatter has no name");
      else if (meta.name !== basename(dir)) risk("warn", "AST04", "name-mismatch", f.name, `calls itself ${meta.name} inside ${basename(dir)}`);
    }
    if (/[\u{E0000}-\u{E007F}]|[\u202A-\u202E\u2066-\u2069]/u.test(text)) risk("fail", "AST04", "invisible-text", f.name, "characters a reviewer cannot see but a model reads");
    else if (/[\u200B\u2060]|(?!^)\uFEFF/u.test(text)) risk("warn", "AST04", "zero-width", f.name, "zero-width characters");
    for (const [level, ast, id, rule, detail] of RISKS) { const m = text.match(rule); if (m) risk(level, ast, id, `${f.name}:${text.slice(0, m.index).split("\n").length}`, detail); }
    if (CODE.has(kind)) {
      for (const [name, rule] of Object.entries(REACH)) if (rule.test(text)) reach.add(name);
      for (const [, host] of text.matchAll(/https?:\/\/([a-z0-9.-]+\.[a-z]{2,})/gi)) hosts.add(host.toLowerCase());
    }
  }
  const hash = sha(Object.entries(files).map(([n, h]) => `${n}\0${h}\n`).join(""));
  return { name: meta.name ?? basename(dir), version: meta.version ?? null, dir, sha256: hash, files, reach: [...reach].sort(), hosts: [...hosts].sort(), risks };
}

export function find(roots) {
  const out = [];
  const look = (dir, depth) => {
    if (existsSync(join(dir, "SKILL.md"))) { out.push(read(dir)); return; }
    if (depth) for (const e of readdirSync(dir, { withFileTypes: true })) if ((e.isDirectory() || e.isSymbolicLink()) && e.name !== "node_modules" && e.name !== ".git") try { look(join(dir, e.name), depth - 1); } catch {}
  };
  for (const root of roots) if (existsSync(root)) look(root, 3);
  return out;
}

const LOCK = "skills.lock.json", SIG = "skills.lock.sig";
const fingerprint = key => sha((key.type === "public" ? key : createPublicKey(key)).export({ type: "spki", format: "der" }));
const lockBytes = file => normal(readFileSync(file));

function main() {
  const flags = {}, words = [];
  for (let i = 2, a = process.argv; i < a.length; i++) a[i] === "--user" || a[i] === "--json" ? flags[a[i].slice(2)] = true : a[i].startsWith("--") ? (flags[a[i].slice(2)] ??= []).push(a[++i]) : words.push(a[i]);
  const command = words.shift(), one = k => flags[k]?.at(-1);
  const roots = words.length ? words : [".agents/skills", ".claude/skills", ...flags.user ? [".agents/skills", ".claude/skills"].map(d => join(homedir(), d)) : []];
  const lockFile = one("lock") ?? LOCK;
  const fail = (message, code = 2) => { console.error(message); process.exit(code); };

  if (command === "keygen") {
    const dir = one("out") ?? join(homedir(), ".axiom"), file = join(dir, "signing-key.pem");
    if (existsSync(file)) fail(`${file} exists; a new key would orphan everything signed with it`);
    const { privateKey, publicKey } = generateKeyPairSync("ed25519");
    mkdirSync(dir, { recursive: true });
    writeFileSync(file, privateKey.export({ type: "pkcs8", format: "pem" }), { mode: 0o600 });
    writeFileSync(join(dir, "signing-key.pub.pem"), publicKey.export({ type: "spki", format: "pem" }));
    return console.log(`Private key: ${file}  (never commit it, keep a backup)\nPublic key:  ${join(dir, "signing-key.pub.pem")}\nFingerprint: ${fingerprint(publicKey)}\nPublish the fingerprint somewhere other than the repository it protects.`);
  }
  if (command === "sign") {
    if (!one("key") || !existsSync(lockFile)) fail(`Usage: sign --key private.pem, with ${lockFile} present`);
    const key = createPrivateKey(readFileSync(one("key")));
    writeFileSync(join(dirname(lockFile), SIG), `${JSON.stringify({ algorithm: "ed25519", key: fingerprint(key), signature: sign(null, lockBytes(lockFile), key).toString("base64") }, null, 2)}\n`);
    return console.log(`Signed ${lockFile} with ${fingerprint(key).slice(0, 16)}...`);
  }
  if (!["inventory", "lock", "check"].includes(command)) fail("Usage: node skill-audit.mjs inventory | lock | check | keygen | sign  (see the top of this file)");

  const skills = find(roots);
  if (!skills.length) fail(`No SKILL.md under ${roots.join(", ")}`);
  const accepted = new Map((flags.accept ?? []).map(a => { const [id, ...why] = a.split(":"); if (!why.join(":").trim()) fail(`--accept ${id} needs a reason, as in ${id}:"read it, only a doc example"`); return [id, why.join(":").trim()]; }));
  const lock = existsSync(lockFile) ? JSON.parse(readFileSync(lockFile, "utf8")) : null;
  const issues = [], add = (level, id, detail) => { if (!issues.some(i => i.detail === detail)) issues.push({ level, id, detail }); };
  const pinned = s => lock?.skills[s.name], state = s => !lock ? "not pinned" : !pinned(s) ? "UNKNOWN" : pinned(s).sha256 === s.sha256 ? "pinned" : "CHANGED";
  const forgiven = (s, r) => accepted.has(r.id) || (pinned(s)?.sha256 === s.sha256 && pinned(s).accepted?.some(a => a.id === r.id));
  for (const s of skills) for (const r of s.risks) add(forgiven(s, r) ? "note" : r.level, `${r.ast}/${r.id}`, `${s.name}/${r.file} ${r.detail}`);

  if (command === "check") {
    if (!lock) fail(`No ${lockFile}. Read the skills, then run: node skill-audit.mjs lock`, 1);
    const sigFile = join(dirname(lockFile), SIG);
    if (one("pub")) {
      const key = createPublicKey(readFileSync(one("pub"))), sig = existsSync(sigFile) ? JSON.parse(readFileSync(sigFile, "utf8")) : null;
      if (!sig) add("fail", "AST02/unsigned", `${SIG} is missing`);
      else if (sig.key !== fingerprint(key) || !verify(null, lockBytes(lockFile), key, Buffer.from(sig.signature, "base64"))) add("fail", "AST02/bad-signature", `${lockFile} was not signed by ${fingerprint(key).slice(0, 16)}...`);
      else add("note", "AST02/signature", `signed by ${sig.key.slice(0, 16)}...`);
    } else if (existsSync(sigFile)) add("note", "AST02/signature", "a signature is present; pass --pub with a key you got elsewhere to verify it");
    for (const s of skills) {
      const p = pinned(s);
      if (!p) { add("fail", "AST02/unknown-skill", `${s.dir} is not in ${lockFile}`); continue; }
      if (p.sha256 === s.sha256) continue;
      const names = [...new Set([...Object.keys(p.files), ...Object.keys(s.files)])].filter(n => p.files[n] !== s.files[n]);
      add("fail", "AST07/changed", `${s.dir}: ${names.slice(0, 5).map(n => `${n} ${!p.files[n] ? "added" : !s.files[n] ? "removed" : "changed"}`).join(", ")}${names.length > 5 ? ` and ${names.length - 5} more` : ""}`);
      const more = [...s.reach.filter(r => !p.reach.includes(r)), ...s.hosts.filter(h => !p.hosts.includes(h))];
      if (more.length) add("fail", "AST03/new-reach", `${s.dir} can now reach: ${more.join(", ")}`);
    }
  }
  const failed = issues.filter(i => i.level === "fail").length;
  if (flags.json) console.log(JSON.stringify({ skills: skills.map(({ files, ...s }) => ({ ...s, files: Object.keys(files).length, state: state(s) })), issues }, null, 2));
  else {
    console.log(`Skill Audit: ${failed ? "BLOCKED" : "PASS"}  (${skills.length} skill folders, ${failed} failures, ${issues.filter(i => i.level === "warn").length} warnings)`);
    for (const s of skills) console.log(`  ${s.name.padEnd(26)} ${(s.version ?? "-").padEnd(8)} ${s.sha256.slice(0, 12)}  ${state(s).padEnd(10)} ${s.dir}\n    code can use: ${s.reach.join(", ") || "nothing, instructions only"}${s.hosts.length ? `; names hosts: ${s.hosts.join(", ")}` : ""}`);
    for (const i of issues) console.log(`  ${i.level.toUpperCase()}  ${i.id}: ${i.detail}`);
  }
  if (command === "lock") {
    if (failed) fail("Not pinned. Read the lines above; if one is harmless, --accept id:reason", 1);
    const entries = {};
    for (const s of skills) {
      if (entries[s.name] && entries[s.name].sha256 !== s.sha256) fail(`Two different skills are called ${s.name}`, 1);
      entries[s.name] = { version: s.version ?? undefined, sha256: s.sha256, reach: s.reach, hosts: s.hosts, accepted: s.risks.map(r => accepted.has(r.id) ? { id: r.id, reason: accepted.get(r.id) } : pinned(s)?.accepted?.find(a => a.id === r.id)).filter(Boolean), files: s.files };
    }
    writeFileSync(lockFile, `${JSON.stringify({ lockVersion: 1, skills: Object.fromEntries(Object.entries(entries).sort()) }, null, 2)}\n`);
    console.log(`Pinned ${Object.keys(entries).length} skills in ${lockFile}. Commit it, so a change shows up in review.`);
    return;
  }
  process.exitCode = failed && command === "check" ? 1 : 0;
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();
