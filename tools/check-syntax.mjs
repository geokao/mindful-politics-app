// Runs `node --check` on every JavaScript file in the project. Exits 1 on the first bad file.
import { spawnSync } from "node:child_process";
import { readdirSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const files = ["site", "worker", "shared", "tools", "tests"].flatMap((dir) =>
  readdirSync(join(root, dir), { recursive: true })
    .map((f) => join(root, dir, f))
    .filter((f) => /\.m?js$/.test(f) && !/node_modules|\.wrangler/.test(f))
);
let bad = 0;
for (const f of files) {
  const r = spawnSync(process.execPath, ["--check", f], { encoding: "utf8" });
  if (r.status !== 0) { bad++; console.error(`BAD ${relative(root, f)}\n${r.stderr}`); }
}
console.log(`${files.length} files checked, ${bad} with syntax errors`);
process.exit(bad || !files.length ? 1 : 0);
