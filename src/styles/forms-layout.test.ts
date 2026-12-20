import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const forms = readFileSync(join(process.cwd(), "src/styles/forms.css"), "utf8");
const controls = readFileSync(join(process.cwd(), "src/styles/controls.css"), "utf8");

// Three layout bugs seen in the browser after the forms round stay fixed.
describe("forms layout", () => {
  it("a repeating section spans all 12 columns of the page grid, also inside a rule wrapper", () => {
    // The section can sit in the cell list or straight in a page card's 12-column grid; both must span the whole line.
    expect(forms).toMatch(/\.pub-cells > \.pub-rep, \.pub-card > \.pub-rep \{ grid-column: 1 \/ -1; \}/);
    // Its own rule, so a browser without :has() still keeps the plain one.
    expect(forms).toMatch(/\.pub-cells > fieldset\.pub-rule:has\(> \.pub-rep\), \.pub-card > fieldset\.pub-rule:has\(> \.pub-rep\) \{ grid-column: 1 \/ -1; \}/);
  });

  it("a label in an entry breaks between words, not letter by letter", () => {
    expect(forms).toMatch(/\.pub-rep-entry \.pub-label \{[^}]*overflow-wrap: break-word; word-break: normal/);
    expect(forms).not.toMatch(/\.pub-rep[^{]*\{[^}]*(overflow-wrap: anywhere|word-break: break-all)/);
  });

  it("the review state control is two equal cells to a line at every width", () => {
    expect(controls).toMatch(/\.seg\.seg-grid\{display:grid;grid-template-columns:repeat\(2,minmax\(0,1fr\)\)/);
    expect(controls).toMatch(/\.seg\.seg-grid button\{[^}]*white-space:nowrap/);
  });

  it("answer rows align the label to the top, so a signature image does not push it down", () => {
    expect(forms).toMatch(/\.rsp-list \.kv \{ align-items: start; \}/);
  });
});
