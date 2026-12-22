import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const css = (name: string) => readFileSync(join(process.cwd(), "src/styles", name + ".css"), "utf8");

// Layout faults found in the browser walk-through of 22 Dec 2026. These read the rules; the sizes were measured in a browser once.
describe("layout faults of the walk-through", () => {
  it("a tab bar in a panel or dialog keeps its height beside a long tab (it clips on a phone, so a flex column squeezed it to 1px)", () => {
    expect(css("overlays")).toContain(".drawer>.pn,.modal>.pn{flex-shrink:0}");
  });

  it("the X of a panel sits in a full-width band, so a field scrolling under it is never half covered", () => {
    const rule = /\.drawer-bar\{([^}]*)\}/.exec(css("work"))![1]!;
    for (const part of ["position:sticky", "top:-22px", "margin:-22px -22px 0", "background:var(--card)", "flex-shrink:0"]) expect(rule).toContain(part);
  });

  it("a quarter-wide question keeps the drag handle and the ... button full size, and the card gives way instead", () => {
    const forms = css("forms");
    expect(forms).not.toMatch(/\.frm-w-25 > \.frm-grip/);
    expect(forms).not.toMatch(/\.frm-w-25 > \.colsel > \.btn/);
    expect(forms).toContain(".frm-row.frm-w-25 > .frm-field { padding-inline: 8px; overflow-wrap: anywhere; }");
    expect(forms).toContain(".frm-row.frm-w-25 > .frm-field .pill-t { white-space: normal; overflow-wrap: normal; }");
  });

  it("the Insert button does not touch the box above it", () => {
    expect(css("forms")).toContain(".stack.file-name-box { gap: 8px; }");
  });

  it("the switches of a choice are 16px apart", () => {
    const choices = css("forms-choices");
    expect(choices).toMatch(/\.opt-row-flags \{\s*column-gap: 16px;/);
    expect(choices).toMatch(/\.opt-child \{[^}]*gap: 6px 16px;/);
  });

  it("a long name stays beside its tick box, and the note under a box lines up with the names", () => {
    const utilities = css("utilities");
    expect(utilities).toMatch(/\.row-center\.check-row \{[^}]*flex-wrap: nowrap;/);
    expect(utilities).toContain(".check-row > input { margin: 2px 0 0; }");
    expect(utilities).toContain(".check-note { margin: 0 0 0 24px; }");
  });

  it("More information stays at least 10px below the field above, with every label of the line still level", () => {
    const info = css("forms-info");
    expect(info).toContain(".pub-head, .pub-row-inline { padding-top: 6px; }");
    expect(info).toContain(".pub-head, .pub-row-inline { padding-top: 10px; }");
  });

  it("the Insert list keeps the focus ring inside and its headings do not look like choices", () => {
    expect(css("forms")).toContain(".frm-insert-list button:focus-visible { outline-offset: -2px; }");
    expect(css("forms")).toMatch(/\.pop \.frm-insert-list \.pop-head \{[^}]*text-transform: uppercase;[^}]*color: var\(--muted\);/);
  });

  it("an email on a narrow screen never breaks in the middle of a word", () => {
    expect(css("esigning-envelope")).toContain('.esg-signers table.t td[data-col="email"] { overflow-wrap: normal; word-break: normal; }');
  });

  it("on a phone the pipeline column of the company Tasks tab fits its half of the row (its desktop width printed it over Assignee)", () => {
    expect(css("companies")).toContain("@media (max-width:640px){.t td[data-col=pipelineName],.t td[data-col=ownerName]{min-width:0}}");
  });

  it("a label beside side-by-side choices is level with them", () => {
    expect(css("forms-choices")).toMatch(/\.pub-row-inline > \.pub-label-line \{\s*padding-top: 9px;/);
  });
});
