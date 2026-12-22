// Source rules that are cheap to check by reading files (CLAUDE.md, rules/*.md).
import { test, expect } from "@playwright/test";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

const SRC = join(process.cwd(), "src");

function files(dir) {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? files(path) : [path];
  });
}
const sources = files(SRC).filter((p) => /\.(js|jsx|mjs|css)$/.test(p));
const read = (p) => readFileSync(p, "utf8");

test("no vh units (svh, lvh and dvh only)", () => {
  for (const path of sources) {
    const hits = read(path).match(/\d(\.\d+)?vh\b/g);
    expect(hits, path).toBeNull();
  }
});

test("no dangerouslySetInnerHTML", () => {
  for (const path of sources) expect(read(path), path).not.toContain("dangerouslySetInnerHTML");
});

test("gsap and its plugins are imported only through @/lib/gsap", () => {
  for (const path of sources) {
    if (path.endsWith(join("lib", "gsap.js"))) continue;
    expect(read(path), path).not.toMatch(/from\s+["'](gsap|gsap\/[^"']+|@gsap\/react)["']/);
  }
});

test("no `stagger` in scene timelines (use addStagger: refreshes break staggered fromTo)", () => {
  for (const path of sources.filter((p) => p.includes(join("src", "components")))) {
    expect(read(path), path).not.toMatch(/\bstagger\s*:/);
  }
});
