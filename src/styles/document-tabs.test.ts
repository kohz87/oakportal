import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const css = readFileSync(join(__dirname, "document-tabs.css"), "utf8");

describe("document tabs", () => {
  it("shows a long name on up to three lines, on one with an ellipsis in a low tab, and never cuts the number of an equal name", () => {
    const label = css.match(/\.doc-tab-label\{([^}]*)\}/)![1]!;
    for (const rule of ["min-width:0", "overflow:hidden", "text-overflow:ellipsis", "-webkit-line-clamp:3"]) expect(label).toContain(rule);
    expect(label).not.toContain("nowrap");
    expect(css).toContain(".is-compact .doc-tab-label{display:block;white-space:nowrap}");
    expect(css.match(/\.doc-tab-num\{([^}]*)\}/)![1]).toContain("flex:none");
  });

  it("the tabs share the width there is, and none grows past 360px; low ones keep the chosen name whole", () => {
    expect(css).toMatch(/\.doc-tab\{flex:1 1 0;max-width:360px;/);
    expect(css).toContain(".is-compact .doc-tab.on .doc-tab-label{display:-webkit-box;white-space:normal}");
  });
});
