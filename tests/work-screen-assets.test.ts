import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

// Style rules and screen paths that a render test cannot see. Paths are relative to the repo root.
const read = (path: string): string => readFileSync(path, "utf8");

describe("work screen assets", () => {
  it("keeps the Stage bar on the right of the Due column on cards wider than 640px", () => {
    const css = read("src/styles/work.css");
    expect(css).toContain("@media(min-width:641px) and (max-width:767.98px),(min-width:641px) and (max-width:900px) and (max-height:560px){table.t td>.segs{margin:0 0 0 auto}");
    expect(css).not.toMatch(/@media\(max-width:900px\)\{table\.t td>\.segs/);
  });

  it("lays the stage segments out as one row of 18px columns", () => {
    const css = read("src/styles/work.css");
    expect(css).toContain("grid-auto-flow:column;grid-auto-columns:18px");
    expect(css).not.toContain("repeat(4,18px)");
  });

  it("lays out the calendar navigation as a three-column grid", () => {
    expect(read("src/styles/work.css")).toContain(".cal-nav{display:grid;grid-template-columns:auto minmax(0,1fr) auto}");
  });

  it("opens a family's services with the family filter, not a families view", () => {
    const paths = JSON.stringify(JSON.parse(read("scripts/screen-paths.json")));
    expect(paths).not.toContain("view=families");
    expect(paths).toContain("/services?family=Corporate%20Tax");
  });

  it("does not document a families view in the contracts", () => {
    expect(read("docs/CONTRACTS.md")).not.toContain("view=families");
  });
});
