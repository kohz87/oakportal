import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

// CONTRACTS section 1: no one-off colours in components. Colours come from tokens.css (canvas code reads them with readCssToken).
function files(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return files(path);
    return /\.(ts|tsx)$/.test(name) && !/\.test\./.test(name) ? [path] : [];
  });
}

describe("colours in components", () => {
  it("has no hex colour literal under src/app or src/components", () => {
    const hits = [...files("src/app"), ...files("src/components")].filter((path) => /#[0-9a-fA-F]{6}\b|#[0-9a-fA-F]{3}\b/.test(readFileSync(path, "utf8")));
    expect(hits).toEqual([]);
  });
});
