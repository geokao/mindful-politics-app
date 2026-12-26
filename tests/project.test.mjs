// Checks on the project as a whole: one source of truth, and nothing private or secret in it.
import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (p) => readFileSync(join(root, p), "utf8");
const SHIPPED = ["README.md", "package.json", ".gitignore", "index.html", "css", "js", ".nojekyll", "docs", "prompts", "shared", "site", "tests", "tools", "worker"];
const files = SHIPPED.flatMap((p) =>
  /\./.test(p.slice(1)) || p === ".gitignore" ? [p] : readdirSync(join(root, p), { recursive: true, withFileTypes: true })
    .filter((e) => e.isFile())
    .map((e) => join(e.parentPath, e.name).slice(root.length + 1))
).filter((f) => !/\.wrangler|node_modules|\.DS_Store/.test(f));

test("the site and the Worker carry the current prompt", () => {
  const r = spawnSync(process.execPath, [join(root, "tools/sync.mjs"), "--check"], { encoding: "utf8" });
  assert.equal(r.status, 0, `Run: npm run sync\n${r.stdout}`);
});

test("no keys, email addresses, or paths from someone's computer in anything that ships", () => {
  const patterns = {
    "an API key": /\b(?:sk-[A-Za-z0-9_-]{16,}|gh[pousr]_[A-Za-z0-9]{20,}|github_pat_\w{20,}|AKIA[0-9A-Z]{16}|AIza[\w-]{30,}|xox[abprs]-[\w-]{10,})/,
    "a private key": /-----BEGIN [A-Z ]*PRIVATE KEY-----/,
    "a filled-in secret": /^\s*(?:LLM_API_KEY|PILOT_CODE)\s*=\s*(?!local-only\s*$)\S+/m,
    "an email address": /\b[\w.+-]+@(?!example\.)[\w-]+\.[a-z]{2,}\b/i,
    "a home folder path": /\/Users\/\w+|\/home\/(?!runner)\w+/,
  };
  // Prove each pattern can fire, so a clean result means something. Built in pieces on purpose.
  const planted = ["sk-" + "a".repeat(24), "-----BEGIN " + "PRIVATE KEY-----", "LLM_API_KEY" + "=abc123", "someone" + "@mail.test", "/Us" + "ers/someone/x"];
  Object.entries(patterns).forEach(([name, re], i) => assert.match(planted[i], re, `the check for ${name} is broken`));
  assert.ok(files.length > 25, `only ${files.length} files found`);
  const hits = files.flatMap((f) => Object.entries(patterns).filter(([, re]) => re.test(read(f))).map(([name]) => `${f}: ${name}`));
  assert.deepEqual(hits, []);
});

test(".gitignore ignores everything except the folders that ship", () => {
  const lines = read(".gitignore").split("\n").filter((l) => l && !l.startsWith("#"));
  assert.equal(lines[0], "/*");
  const allowed = lines.filter((l) => l.startsWith("!/")).map((l) => l.slice(2).replace(/\/$/, ""));
  assert.deepEqual(allowed.sort(), [...SHIPPED].sort());
  for (const never of [".dev.vars", ".wrangler/", "node_modules/"]) assert.ok(lines.includes(never), never);
});

test("wrangler.toml holds placeholders only", () => {
  const toml = read("worker/wrangler.toml");
  assert.match(toml, /^name = ".*placeholder"/m);
  assert.doesNotMatch(toml, /^\s*(?:account_id|route|routes|zone_id)\b/m);
  assert.doesNotMatch(toml, /^\s*(?:LLM_API_KEY|PILOT_CODE)\s*=/m);
});

test("GitHub Pages can serve the prototype from the repo root", () => {
  assert.ok(existsSync(join(root, "index.html")));
  assert.ok(existsSync(join(root, "css/styles.css")));
  assert.ok(existsSync(join(root, "js/app.js")));
  assert.equal(read("index.html"), read("site/index.html"));
});

test("every file the README and the docs mention exists", () => {
  for (const doc of ["README.md", "docs/PROMPT-SPEC.md"]) {
    const paths = [...read(doc).matchAll(/`((?:site|worker|prompts|shared|tools|tests|docs|\.github)\/[\w./-]*)`/g)].map((m) => m[1]);
    assert.ok(paths.length > 3, doc);
    for (const p of paths) assert.ok(existsSync(join(root, p)), `${doc} mentions ${p}`);
  }
});

test("the product spec quotes the exact prompt and schema", { skip: !existsSync(join(root, "out/product-spec.md")) }, () => {
  const spec = read("out/product-spec.md");
  assert.ok(spec.includes(read("prompts/translator-system.md").trim()), "the prompt in the spec is out of date");
  assert.ok(spec.includes(read("prompts/output-schema.json").trim()), "the schema in the spec is out of date");
  for (let n = 1; n <= 10; n++) assert.match(spec, new RegExp(`^## ${n}\\. `, "m"), `section ${n}`);
  assert.doesNotMatch(spec, /\{\{|\}\}(?!\s*[,}\]]|$)/m, "an unfilled blank");
});
