import { describe, expect, it } from "vitest";
import { parseRepairArgs } from "../../scripts/billing/lib/parse-repair-args";

describe("parseRepairArgs", () => {
  it("is a dry run by default, and always needs --out", () => {
    expect(parseRepairArgs(["--out", "r.json"])).toEqual({ apply: false, out: "r.json", workspaceId: undefined });
    expect(parseRepairArgs(["--dry-run", "--out", "r.json"]).apply).toBe(false);
    expect(() => parseRepairArgs([])).toThrow(/--out/);
    expect(() => parseRepairArgs(["--apply"])).toThrow(/--out/);
  });

  it("applies only when asked, with an optional workspace", () => {
    expect(parseRepairArgs(["--apply", "--out", "r.json"])).toEqual({ apply: true, out: "r.json", workspaceId: undefined });
    expect(parseRepairArgs(["--apply", "--workspace", "w1", "--out", "r.json"])).toEqual({ apply: true, out: "r.json", workspaceId: "w1" });
  });

  it("refuses unknown, conflicting and incomplete arguments", () => {
    expect(() => parseRepairArgs(["--apply", "--dry-run", "--out", "x"])).toThrow(/not both/);
    expect(() => parseRepairArgs(["--force"])).toThrow(/Unknown argument/);
    expect(() => parseRepairArgs(["--apply", "--out"])).toThrow(/needs a file path/);
    expect(() => parseRepairArgs(["--out", "x", "--workspace", "--apply"])).toThrow(/needs a workspace id/);
    expect(() => parseRepairArgs(["--out", "x", "--workspace", ""])).toThrow(/needs a workspace id/);
    expect(() => parseRepairArgs(["--out", "x", "--workspace", "  "])).toThrow(/needs a workspace id/);
    expect(() => parseRepairArgs(["--out", ""])).toThrow(/needs a file path/);
  });
});
