import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";

// A test that makes a temporary folder has to remove it, or runs fill up /tmp. This reads every test file and test helper.
// It is a rough guard: any rm( in the file passes, whatever it removes, and a folder made with mkdir under tmpdir() is not seen.
const ROOT = process.cwd();

function testSources(dir: string, all: boolean): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return testSources(path, all);
    return (all ? /\.(ts|tsx)$/ : /\.test\.tsx?$/).test(entry.name) ? [path] : [];
  });
}

describe("temporary folders in tests", () => {
  it("every file that makes one also removes it", () => {
    const files = [...testSources(join(ROOT, "tests"), true), ...testSources(join(ROOT, "src"), false)];
    const left = files.filter((file) => {
      const text = readFileSync(file, "utf8");
      return /\bmkdtemp(Sync)?\(/.test(text) && !/\brm(Sync)?\(/.test(text);
    });
    expect(left.map((file) => relative(ROOT, file))).toEqual([]);
  });
});
