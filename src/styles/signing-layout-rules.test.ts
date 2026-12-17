import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

// The signing page's layout rules, read from its stylesheets. Whitespace is dropped before comparing, so the formatting of the
// CSS does not matter. A selector's declarations are every block that has exactly that selector.
const sheets = ["esigning-sign.css", "esigning-viewer.css", "touch.css"].map((name) => readFileSync(join(__dirname, name), "utf8")).join("\n").replace(/\/\*[\s\S]*?\*\//g, "");

describe("signing page layout rules", () => {
  function declarations(selector: string): string {
    const blocks = [...sheets.matchAll(/([^{}]+)\{([^{}]*)\}/g)];
    return blocks
      .filter((match) => match[1]!.replace(/\s+/g, " ").trim() === selector)
      .map((match) => match[2]!.replace(/\s+/g, ""))
      .join(";");
  }

  it("keeps the ... menu inside the screen width and its items from forcing it wider", () => {
    expect(declarations(".sgn-head .colsel .pop")).toContain("width:min(320px,calc(100vw-32px))");
    expect(declarations(".sgn-head .colsel .pop .sgn-menu-item")).toContain("min-width:0");
  });

  it("cuts a long document name to one line with an ellipsis in the picker and its list", () => {
    const name = declarations(".sgn-picker-name");
    expect(name).toContain("text-overflow:ellipsis");
    expect(name).toContain("white-space:nowrap");
    expect(declarations(".sgn-picker .pop")).toMatch(/width:[^;]*100vw/);
  });

  it("gives the current signature panel room around its picture", () => {
    const current = declarations(".sgn-current");
    expect(current).toContain("padding:12px");
    expect(current).toContain("gap:8px");
  });

  it("lets the caption's buttons take clicks while the caption itself does not", () => {
    expect(declarations(".sgn-caption-acts .btn")).toContain("pointer-events:auto");
    expect(declarations(".sgn-caption")).toContain("pointer-events:none");
  });

  it("gives the caption buttons a hover state in paper colours", () => {
    expect(declarations(".sgn-caption-acts .btn:hover")).toContain("background:var(--paper-optional-bg)");
  });

  it("lifts the sheet holding the current field above its neighbours", () => {
    expect(declarations(".sgn-page[data-current]")).toContain("z-index:1");
  });

  it("gives the caption buttons a 44px touch target", () => {
    expect(declarations(".sgn-caption .sgn-caption-acts .btn")).toContain("min-height:44px");
  });
});
