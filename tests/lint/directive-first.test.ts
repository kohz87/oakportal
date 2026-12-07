import { describe, expect, it } from "vitest";
import { directiveFirst } from "./directive-first";
import { isAppSource } from "./is-app-source";
import { scanRule } from "./scan-rule";

const run = (code: string) => directiveFirst("src/x/a.ts", code);

describe("use server and use client come first", () => {
  it("catches a directive below an import", () => {
    const hits = run('import { a } from "a";\n"use server";\nexport const b = a;');
    expect(hits).toHaveLength(1);
    expect(hits[0].line).toBe(2);
    expect(hits[0].message).toContain("above every import");
    expect(run('const x = 1;\n"use client";')).toHaveLength(1);
  });
  it("accepts a directive at the top, after comments, and a function-level one", () => {
    expect(run('"use server";\n\nimport { a } from "a";')).toEqual([]);
    expect(run('// A comment\n/* more */\n"use client";\nimport { a } from "a";')).toEqual([]);
    expect(run('import { a } from "a";\nexport async function f() {\n  "use server";\n  return a;\n}')).toEqual([]);
  });
  it("is clean on every file today", () => {
    expect(scanRule(directiveFirst, ["src"], isAppSource)).toEqual([]);
  });
});
