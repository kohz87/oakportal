import { describe, expect, it } from "vitest";
import { compareTokens } from "../../scripts/mockup-compare/lib/compare-tokens.mjs";
import { diffStyles } from "../../scripts/mockup-compare/lib/diff-styles.mjs";
import { parseTokenBlocks } from "../../scripts/mockup-compare/lib/parse-token-blocks.mjs";
import { resolveScheme } from "../../scripts/mockup-compare/lib/resolve-scheme.mjs";
import { splitTopLevel } from "../../scripts/mockup-compare/lib/split-top-level.mjs";

describe("mockup comparison helpers", () => {
  it("picks the light or dark argument of light-dark()", () => {
    expect(resolveScheme("light-dark(#FFFFFF,#17171B)", "light")).toBe("#FFFFFF");
    expect(resolveScheme("light-dark(#FFFFFF,#17171B)", "dark")).toBe("#17171B");
  });

  it("resolves light-dark() nested inside another value", () => {
    const raw = "linear-gradient(135deg,light-dark(#27272A,#2A2A30) 0%,light-dark(#09090B,#141418) 100%)";
    expect(resolveScheme(raw, "dark")).toBe("linear-gradient(135deg,#2A2A30 0%,#141418 100%)");
  });

  it("splits on top-level commas only", () => {
    expect(splitTopLevel("rgba(1,2,3,.5), red")).toEqual(["rgba(1,2,3,.5)", "red"]);
  });

  it("reads :root and the dark override block", () => {
    const tokens = parseTokenBlocks(":root{color-scheme:light dark;--a:1px;--b:light-dark(red,blue)}:root[data-theme=dark]{--a:2px}");
    expect(tokens.base).toEqual({ "--a": "1px", "--b": "light-dark(red,blue)" });
    expect(tokens.dark).toEqual({ "--a": "2px" });
  });

  it("marks tokens as same, different or missing", () => {
    const mock = parseTokenBlocks(":root{--a:light-dark(#fff,#000);--b:1px;--c:2px}");
    const app = parseTokenBlocks(":root{--a:light-dark(#FFF,#111);--b:1px;--d:3px}");
    const status = Object.fromEntries(compareTokens(mock, app).map((r) => [r.name, r.status]));
    expect(status).toEqual({ "--a": "different", "--b": "same", "--c": "missing", "--d": "missing" });
  });

  it("lists differing properties and roles present on one side only", () => {
    const rows = diffStyles(
      { card: { "font-size": "14px", "border-radius": "22px" }, pill: { "font-size": "12px" } },
      { card: { "font-size": "14px", "border-radius": "16px" }, tabs: { gap: "4px" } },
    );
    expect(rows).toEqual([
      { role: "card", prop: "border-radius", mock: "22px", app: "16px" },
      { role: "pill", prop: "(element)", mock: "present", app: "absent" },
      { role: "tabs", prop: "(element)", mock: "absent", app: "present" },
    ]);
  });
});
