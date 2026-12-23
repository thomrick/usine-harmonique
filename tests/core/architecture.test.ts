import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const CORE_DIR = join(import.meta.dirname, "../../src/core");

function listTsFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return listTsFiles(path);
    return path.endsWith(".ts") ? [path] : [];
  });
}

const FORBIDDEN: readonly RegExp[] = [
  /from\s+["']pixi\.js["']/,
  /from\s+["']tone["']/,
  /from\s+["']\.\.\/(audio|render|ui|i18n)\b/,
  /\b(window|document|requestAnimationFrame)\b/,
];

describe("architecture : src/core est pur", () => {
  for (const file of listTsFiles(CORE_DIR)) {
    it(`${file.slice(CORE_DIR.length + 1)} n'utilise ni pixi, ni tone, ni le DOM`, () => {
      const source = readFileSync(file, "utf8");
      for (const pattern of FORBIDDEN) expect(source).not.toMatch(pattern);
    });
  }
});
