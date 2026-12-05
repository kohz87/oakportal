import { describe, expect, it } from "vitest";
import { noMachinePaths } from "./no-machine-paths";
import { scanRule } from "./scan-rule";

const HOME = "/ho" + "me/";
const run = (code: string) => noMachinePaths("src/x/a.ts", code);

describe("no machine paths in code or tests", () => {
  it("catches a home-directory path", () => {
    const hits = run('const a = 1;\nconst p = "' + HOME + 'someone/file";');
    expect(hits).toHaveLength(1);
    expect(hits[0].line).toBe(2);
    expect(run("join('" + HOME + "x')")).toHaveLength(1);
    expect(run('const u = "file://' + HOME + 'someone/a.html";')).toHaveLength(1);
  });
  it("accepts module paths that contain a home folder", () => {
    expect(run('import { x } from "@/server' + HOME + 'x";')).toEqual([]);
    expect(run('import { y } from "../' + HOME.slice(1) + 'y";')).toEqual([]);
  });
  it("is clean on src, tests and scripts today", () => {
    expect(scanRule(noMachinePaths, ["src", "tests", "scripts"], (path) => /\.(tsx?|mjs)$/.test(path))).toEqual([]);
  });
});
