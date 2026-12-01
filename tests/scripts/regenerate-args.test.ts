import { describe, expect, it } from "vitest";
import { parseRegenerateArgs } from "../../scripts/deadlines/lib/parse-regenerate-args";

describe("parseRegenerateArgs", () => {
  it("defaults to a dry run and needs --out", () => {
    expect(parseRegenerateArgs(["--out", "r.json"])).toEqual({ apply: false, out: "r.json", workspaceId: undefined });
    expect(() => parseRegenerateArgs([])).toThrow("--out");
    expect(() => parseRegenerateArgs(["--apply"])).toThrow("--out");
  });
  it("reads --apply and --workspace", () => {
    expect(parseRegenerateArgs(["--apply", "--out", "r.json", "--workspace", "w1"])).toEqual({ apply: true, out: "r.json", workspaceId: "w1" });
  });
  it("refuses both modes, a missing value and unknown arguments", () => {
    expect(() => parseRegenerateArgs(["--apply", "--dry-run", "--out", "r.json"])).toThrow("not both");
    expect(() => parseRegenerateArgs(["--out"])).toThrow("needs a file path");
    expect(() => parseRegenerateArgs(["--out", "r.json", "--force"])).toThrow("Unknown argument");
  });
});
