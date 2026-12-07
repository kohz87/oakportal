import { describe, expect, it } from "vitest";
import { noTestFileImports } from "./no-test-file-imports";
import { scanRule } from "./scan-rule";

const run = (code: string) => noTestFileImports("src/x/a.test.ts", code);

describe("tests do not import other test files", () => {
  it("catches an import of a test file, in every form", () => {
    expect(run('import { helper } from "./other.test";')[0].message).toContain("non-test file");
    expect(run('import { helper } from "../other.test.ts";')).toHaveLength(1);
    expect(run('export * from "./other.test";')).toHaveLength(1);
    expect(run('const m = await import("./other.test");')).toHaveLength(1);
  });
  it("accepts helpers and ordinary modules", () => {
    expect(run('import { helper } from "./test-helper";\nimport { x } from "@/lib/latest";')).toEqual([]);
  });
  it("is clean on every test file today", () => {
    expect(scanRule(noTestFileImports, ["src", "tests"], (path) => /\.test\.tsx?$/.test(path))).toEqual([]);
  });
});
