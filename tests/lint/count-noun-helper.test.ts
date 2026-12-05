import { describe, expect, it } from "vitest";
import { countNounHelper } from "./count-noun-helper";
import { isAppSource } from "./is-app-source";
import { scanRule } from "./scan-rule";

const run = (code: string) => countNounHelper("src/x/msg.ts", code);

describe("counted nouns use countNoun", () => {
  it("catches a counted noun written by hand", () => {
    expect(run("const a = `${n} documents`;")[0].message).toContain("countNoun");
    expect(run("const a = `Moved ${rows.length} tasks`;")).toHaveLength(1);
    expect(run('const a = "of " + total + " items";')).toHaveLength(1);
    expect(run('const a = count + " results";')).toHaveLength(1);
  });
  it("accepts countNoun and wording that is not a count", () => {
    expect(run('const a = countNoun(n, "document");')).toEqual([]);
    expect(run("const a = `${user.name} tasks`;")).toEqual([]);
    expect(run('const a = "Choose " + label + " files";')).toEqual([]);
    expect(run("const a = `${n} days`;")).toEqual([]);
  });
  it("is clean on every file today", () => {
    expect(scanRule(countNounHelper, ["src"], isAppSource)).toEqual([]);
  });
});
