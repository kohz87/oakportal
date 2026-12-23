import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const css = (name: string) => readFileSync(join(__dirname, name), "utf8");

// The plain-CSS rule that keeps a document's name from looking like the small grey line under it.
describe("envelope page layout", () => {
  // Bug: beside long pages the last card of the side column was stretched down to their end.
  it("leaves the last card beside the pages its own height", () => {
    expect(css("layout.css")).toContain(".side-col>.card:last-child{flex:1}");
    expect(css("esigning-envelope.css")).toContain(".esg-col-top + .side-col > .card:last-child { flex: 0 0 auto; }");
  });

  it("stands a Back button off the title, in the shared page head", () => {
    expect(css("layout.css")).toContain(".head .crumb:has(.btn){overflow:visible;margin-bottom:6px}");
  });
});
