// Identity admin — raw client sanctioned by CONTRACTS section 2 and eslint.config.mjs
import { describe, expect, it } from "vitest";
import { diffGrants } from "./diff-grants";
import { parseGrantKeys } from "./parse-grant-keys";

describe("diffGrants", () => {
  it("lists what to add and what to remove, sorted", () => {
    const current = new Set(["companies:READ", "tasks:READ"]);
    const wanted = new Set(["companies:READ", "vault:CREATE", "billing:READ"]);
    expect(diffGrants(current, wanted)).toEqual({
      added: ["billing:READ", "vault:CREATE"],
      removed: ["tasks:READ"],
    });
  });

  it("is empty when nothing changed", () => {
    const same = new Set(["companies:READ"]);
    expect(diffGrants(same, new Set(same))).toEqual({ added: [], removed: [] });
  });
});

describe("parseGrantKeys", () => {
  it("accepts known resource and action pairs and collapses duplicates", () => {
    expect([...parseGrantKeys(["companies:READ", "companies:READ", "audit:APPROVE"])].sort()).toEqual([
      "audit:APPROVE",
      "companies:READ",
    ]);
  });

  it("refuses an unknown resource or action", () => {
    expect(() => parseGrantKeys(["nosuch:READ"])).toThrow();
    expect(() => parseGrantKeys(["companies:EXECUTE"])).toThrow();
    expect(() => parseGrantKeys(["companies"])).toThrow();
  });
});
