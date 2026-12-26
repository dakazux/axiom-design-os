// AXIOM as an MCP server: JSON-RPC, one message per line, over stdio.
// Pages come from http(s) or from files inside the folder it was started in.
import { execFile } from "node:child_process";
import { existsSync, readFileSync, realpathSync } from "node:fs";
import { dirname, join, relative, isAbsolute } from "node:path";
import { createInterface } from "node:readline";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), ".."), skills = join(root, ".agents/skills");
const VERSIONS = ["2025-11-25", "2025-06-18", "2025-03-26", "2024-11-05"];
const AUDITS = { tell: "axiom/scripts/tell-score.mjs", mobile: "axiom/scripts/mobile-audit.mjs", craft: "axiom/scripts/craft-audit.mjs", access: "axiom/scripts/access-audit.mjs", honesty: "axiom/scripts/honesty-audit.mjs", speed: "axiom/scripts/vitals-audit.mjs", motion: "axiom-effect-research/scripts/motion-audit.mjs" };
const REGISTERS = ["cinematic", "editorial", "instrumental", "minimal"];
const text = description => ({ type: "string", description });
const TOOLS = [
  { name: "audit_page", description: "Open a page as a phone and a desktop in a real browser and measure one aspect: tell (looks generated), mobile, craft (type, language, honesty), access (keyboard, focus), honesty (fake urgency, hidden refusal, traps), speed (LCP, INP, CLS, weight) or motion. Call once per aspect.", inputSchema: { type: "object", properties: { page: text("http(s) address, or a path inside the working folder"), aspect: { type: "string", enum: Object.keys(AUDITS) } }, required: ["page", "aspect"] }, annotations: { readOnlyHint: true, openWorldHint: true } },
  { name: "deal_directions", description: "Deal three design directions to choose from before designing, so the page does not start from a model's habits.", inputSchema: { type: "object", properties: { register: { type: "string", enum: REGISTERS } }, required: ["register"] }, annotations: { readOnlyHint: false, destructiveHint: false } },
  { name: "compile_colour", description: "Turn one colour into checked light and dark tokens (CSS, OKLCH).", inputSchema: { type: "object", properties: { seed: text("what people press, e.g. #1f6f5c"), ground: text("optional colour that tints surfaces and text") }, required: ["seed"] }, annotations: { readOnlyHint: true } },
  { name: "check_skills", description: "List the agent skills in this project, what their code can reach, and whether they changed since they were pinned.", inputSchema: { type: "object", properties: {} }, annotations: { readOnlyHint: true } }
];
const run = (script, args) => new Promise(done => execFile(process.execPath, [join(skills, script), ...args], { maxBuffer: 1e7, timeout: 170_000 }, (error, out, err) => done({ out: `${out}${err}`.trim(), code: typeof error?.code === "number" ? error.code : error ? 2 : 0 })));

function pageOf(value) {
  if (typeof value !== "string" || value.startsWith("-")) throw new Error("page must be an address or a path");
  if (/^https?:\/\//i.test(value)) return value;
  if (/^[a-z]+:/i.test(value) && !/^[a-z]:[\\/]/i.test(value)) throw new Error("only http and https addresses are opened");
  if (!existsSync(value)) throw new Error(`not found: ${value}`);
  const inside = relative(realpathSync(process.cwd()), realpathSync(value));
  if (inside.startsWith("..") || isAbsolute(inside)) throw new Error("the file is outside the working folder");
  return value;
}
const colour = v => { if (typeof v !== "string" || !/^[#\w().,%/ ]{3,60}$/.test(v)) throw new Error(`not a colour: ${v}`); return v; };
async function call(name, a = {}) {
  if (name === "audit_page") { if (!AUDITS[a.aspect]) throw new Error(`aspect is one of ${Object.keys(AUDITS).join(", ")}`); return run(AUDITS[a.aspect], [pageOf(a.page)]); }
  if (name === "deal_directions") { if (!REGISTERS.includes(a.register)) throw new Error(`register is one of ${REGISTERS.join(", ")}`); return run("axiom/scripts/deal.mjs", ["--register", a.register]); }
  if (name === "compile_colour") return run("axiom/scripts/color.mjs", ["build", "--seed", colour(a.seed), ...a.ground ? ["--ground", colour(a.ground)] : []]);
  if (name === "check_skills") return run("axiom-gatekeeper/scripts/skill-audit.mjs", [existsSync("skills.lock.json") ? "check" : "inventory"]);
  return null;
}

const send = message => process.stdout.write(`${JSON.stringify({ jsonrpc: "2.0", ...message })}\n`);
let queue = Promise.resolve(); // audits measure time, so they never overlap
async function handle({ id, method, params = {} }) {
  if (id === undefined) return;
  if (method === "initialize") return send({ id, result: { protocolVersion: VERSIONS.includes(params.protocolVersion) ? params.protocolVersion : VERSIONS[0], capabilities: { tools: {} }, serverInfo: { name: "axiom", version: JSON.parse(readFileSync(join(root, "package.json"), "utf8")).version } } });
  if (method === "ping") return send({ id, result: {} });
  if (method === "tools/list") return send({ id, result: { tools: TOOLS } });
  if (method !== "tools/call") return send({ id, error: { code: -32601, message: `Unknown method: ${method}` } });
  queue = queue.then(async () => {
    try {
      const r = await call(params.name, params.arguments);
      // A failed audit is an answer; only an audit that could not run is an error.
      send(r ? { id, result: { content: [{ type: "text", text: r.out }], isError: r.code === 2 } } : { id, error: { code: -32602, message: `Unknown tool: ${params.name}` } });
    } catch (e) { send({ id, result: { content: [{ type: "text", text: e.message }], isError: true } }); }
  });
}
createInterface({ input: process.stdin }).on("line", line => {
  if (!line.trim()) return;
  let message; try { message = JSON.parse(line); } catch { return send({ id: null, error: { code: -32700, message: "Not JSON" } }); }
  handle(message);
});
