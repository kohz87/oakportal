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

  it("the question menu button keeps its width beside a long question", () => {
    expect(forms).toMatch(/\.frm-row > \.colsel \{ flex: none; \}/);
  });

  it("a narrow question card puts its pills under the text, so the title keeps the width", () => {
    expect(forms).toContain(".frm-row > .frm-field { flex: 1 1 auto; min-width: 0; width: auto; flex-wrap: wrap; align-content: center; row-gap: 6px; }");
    expect(forms).toContain(".frm-row > .frm-field > .a { flex: 1 1 110px; }");
    expect(forms).toContain(".frm-row > .frm-field > .acts { flex: 0 1 auto; }");
  });

  it("a quarter-wide question on a laptop-sized canvas gives up card padding, so its title fits", () => {
    const block = forms.match(/@container frm-canvas \(min-width: 640px\) and \(max-width: 820px\) \{\n([\s\S]*?)\n\}/)?.[1] ?? "";
    expect(block).toContain(".frm-row.frm-w-25 { gap: 2px; }");
    expect(block).toContain(".frm-row.frm-w-25 > .frm-field { padding-inline: 8px; overflow-wrap: anywhere; }");
  });

  it("a settings card keeps its subtitle close to its title inside frm-space", () => {
    expect(forms).toContain(".frm-space .card-h .stack { gap: 2px; }");
  });

  it("panels and cards marked frm-space put form spacing between fields and buttons", () => {
    expect(forms).toContain(".frm-space .stack, .stack.frm-space { gap: 14px; }");
    expect(forms).toContain(".frm-space .stack.tight { gap: 4px; }");
    expect(forms).toContain(".frm-space .stack > p, .stack.frm-space > p { margin: 0; }");
    expect(forms).toContain(".frm-space .sec-label:not(:first-child) { margin-top: 10px; }");
    expect(forms).toContain(".frm-space [data-tab]:not([hidden]) { display: grid; grid-template-columns: minmax(0, 1fr); gap: 14px; }");
    expect(forms).toMatch(/\+ :is\(\.foot-note, \.mut\) \{ margin-top: -8px; \}/);
    expect(forms).toContain(".frm-insert-list { max-height: 50vh; overflow-y: auto; }");
    expect(forms).toContain(".frm-insert-list { max-width: calc(100vw - 72px); overflow-wrap: anywhere; }");
  });

  it.each([
    ["builder/_components/FieldEditDrawer.tsx", 'className="frm-space"'],
    ["builder/_components/RepeatMarkerDrawerBody.tsx", 'className="stack frm-space"'],
    ["responses/[rid]/_components/ResponseReviewCard.tsx", 'className="stack frm-space"'],
    ["_components/ExportResponsesDialog.tsx", 'className="stack frm-space"'],
    ["builder/_components/InfoTextEditor.tsx", 'className="stack form-gap"'],
    ["_components/settings/ResponseColumnsCard.tsx", 'className="stack tight"'],
    ["_components/ResponseTagsDialog.tsx", 'className="stack frm-space"'],
  ])("%s spaces its fields and buttons", (path, className) => {
    expect(readFileSync(join(process.cwd(), "src/app/(staff)/documents/forms/[id]", path), "utf8")).toContain(className);
  });

  it("answer rows align the label to the top, so a signature image does not push it down", () => {
    expect(forms).toMatch(/\.rsp-list \.kv \{ align-items: start; \}/);
  });
});
