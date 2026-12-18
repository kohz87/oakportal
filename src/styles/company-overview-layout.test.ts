import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const css = readFileSync(join(__dirname, "companies.css"), "utf8");

// The company overview card grid: one column on a phone, two on a tablet (wide cards span two), four on desktop.
describe("company overview card grid", () => {
  it("is one column by default", () => {
    expect(css).toContain(".ov-grid{display:grid;gap:20px;grid-template-columns:minmax(0,1fr);align-items:stretch}");
  });

  it("is two columns from the wide breakpoint, and the wide cards and the last card span both", () => {
    expect(css).toContain("@media(min-width:768px) and (min-height:561px),(min-width:901px){.ov-grid{grid-template-columns:repeat(2,minmax(0,1fr))}.ov-2,.ov-3,.ov-last{grid-column:span 2}}");
  });

  it("is four columns on desktop, with the planned spans and no dense flow (a hidden card is covered by a wider neighbour instead)", () => {
    expect(css).toContain("@media(min-width:1280px){.ov-grid{grid-template-columns:repeat(4,minmax(0,1fr))}.ov-2{grid-column:span 2}.ov-3{grid-column:span 3}.ov-last{grid-column:span 1}}");
  });

  it("never reorders cards", () => {
    expect(css).not.toContain("dense");
  });

  it("stacks the label above the value in a narrow card", () => {
    expect(css).toContain(".ov-grid>.card{min-width:0;container-type:inline-size}");
    expect(css).toContain("@container (max-width:360px){.ov-grid .kv{grid-template-columns:minmax(0,1fr);gap:2px}");
  });
});
