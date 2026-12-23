import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const css = readFileSync(join(__dirname, "document-tabs.css"), "utf8");

describe("document tabs", () => {
  it("cuts a long name with an ellipsis on one line, and never the number of an equal name", () => {
    const label = css.match(/\.doc-tab-label\{([^}]*)\}/)![1]!;
    for (const rule of ["min-width:0", "overflow:hidden", "text-overflow:ellipsis", "white-space:nowrap"]) expect(label).toContain(rule);
    expect(css.match(/\.doc-tab-num\{([^}]*)\}/)![1]).toContain("flex:none");
  });

  it("two documents keep the width of two tabs: none grows past 230px", () => {
    expect(css).toMatch(/\.doc-tab\{flex:0 1 230px;width:230px;/);
  });
});
