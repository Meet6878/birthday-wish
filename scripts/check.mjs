// npm run check: lint, refuse TypeScript files in src/, then a production build.
// Plain Node so it behaves the same on Windows and macOS.
import { spawnSync } from "node:child_process";
import { existsSync, readdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const TS_FILE = /\.(ts|tsx|mts|cts)$/i;

function runNode(label, script, args) {
  const bin = path.join(root, script);
  if (!existsSync(bin)) fail(label, `missing ${script}. Run npm install first.`);
  console.log(`\n▶ ${label}`);
  const started = Date.now();
  const result = spawnSync(process.execPath, [bin, ...args], { cwd: root, stdio: "inherit" });
  if (result.status !== 0) fail(label, `exited with code ${result.status}`);
  console.log(`✓ ${label} (${((Date.now() - started) / 1000).toFixed(1)}s)`);
}

function findTypeScript(dir) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return findTypeScript(full);
    return TS_FILE.test(entry.name) ? [path.relative(root, full)] : [];
  });
}

function fail(label, reason) {
  console.error(`\n✗ ${label}: ${reason}`);
  process.exit(1);
}

runNode("Lint", "node_modules/eslint/bin/eslint.js", [
  ".",
  "--cache",
  "--cache-location",
  "node_modules/.cache/eslint/",
]);

console.log("\n▶ No TypeScript in src/");
const tsFiles = findTypeScript(path.join(root, "src"));
if (tsFiles.length) fail("No TypeScript in src/", `found:\n  ${tsFiles.join("\n  ")}`);
console.log("✓ No TypeScript in src/");

runNode("Production build", "node_modules/next/dist/bin/next", ["build"]);

console.log("\nAll checks passed.");
