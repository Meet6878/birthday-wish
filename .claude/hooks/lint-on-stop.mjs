// Claude Code Stop hook: runs ESLint and blocks Claude from finishing while lint fails.
// Exit 2 + stderr = "keep working, here is why". Exit 0 = allow stop.
// Claude Code itself caps repeated blocks, so this cannot loop forever.
import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import path from "node:path";

const projectDir = process.env.CLAUDE_PROJECT_DIR || process.cwd();
const eslintBin = path.join(projectDir, "node_modules", "eslint", "bin", "eslint.js");

// Without installed dependencies there is nothing to run; do not trap the session.
if (!existsSync(eslintBin)) process.exit(0);

const result = spawnSync(
  process.execPath,
  [eslintBin, ".", "--cache", "--cache-location", "node_modules/.cache/eslint/"],
  { cwd: projectDir, encoding: "utf8", maxBuffer: 16 * 1024 * 1024 },
);

if (result.status === 0) process.exit(0);

const output = `${result.stdout || ""}${result.stderr || ""}`.trim().split("\n");
const tail = output.slice(-60).join("\n");
process.stderr.write(
  `ESLint failed. Fix these problems before finishing (npm run lint):\n\n${tail}\n`,
);
process.exit(2);
