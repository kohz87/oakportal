import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const css = (name: string) => readFileSync(join(__dirname, name), "utf8");

// Plain-CSS rules behind the long-name and records fixes of the last re-audit.
describe("long names and records", () => {
  it("shows a company suggestion on at most two lines", () => {
    expect(css("toolbar.css")).toMatch(/\.cpick-txt\{[^}]*-webkit-line-clamp:2/);
  });
  it("hides the Preview start hint while search results are showing", () => {
    expect(css("people.css")).toContain(".cl-pick:has(.list)~.cl-hint{display:none}");
  });
  it("keeps the drop-zone upload icon at its size", () => {
    expect(css("companies.css")).toContain(".co-drop-inline>svg{flex:none}");
  });
  it("gives the edit note under a logged entry its own line", () => {
    expect(css("data.css")).toContain(".comm-edited{display:block");
  });
});
