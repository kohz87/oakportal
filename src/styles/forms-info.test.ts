import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const css = readFileSync(join(process.cwd(), "src/styles/forms-info.css"), "utf8");

describe("forms-info.css", () => {
  it("uses tokens only: no hex colours and no rgb or hsl functions", () => {
    expect(css).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
    expect(css).not.toMatch(/\brgba?\(/);
    expect(css).not.toMatch(/\bhsla?\(/);
  });

  it("defines every tint class", () => {
    for (const tint of ["grey", "blue", "green", "amber", "red", "violet"]) {
      expect(css).toContain(".pub-tint-" + tint);
    }
  });

  it("hides a card whose children are all hidden rule wrappers", () => {
    expect(css).toContain(".pub-card:not(:has(> :not(fieldset[hidden])))");
  });

  it("anchors a hover tip to the label line at full width, so it cannot run off a phone screen", () => {
    expect(css).toContain(".pub-label-line .info-tip { position: static; }");
    expect(css).toMatch(/\.pub-label-line \.info-tip-pop \{[^}]*inset-inline: 0/);
  });

  it("gives an info block a box, and keeps the FAQ main toggle's arrow", () => {
    expect(css).toMatch(/\.pub-info \{[^}]*border: 1px solid var\(--hair\)/);
    expect(css).toContain("summary.pub-faq-head { display: list-item;");
    expect(css).toContain(".pub-faq-list { display: grid;");
  });

  it("keeps a FAQ triangle on the line of its title, whatever block tag the stored title holds", () => {
    expect(css).toContain("summary.pub-faq-head > .pub-label { display: inline; }");
    const tags = "\\(p, h1, h2, h3, h4, h5, h6, div, ul, ol, blockquote\\)";
    expect(css).toMatch(new RegExp("\\.pub-faq-head :is" + tags + ",\\s*\\.pub-faq summary :is" + tags + " \\{[^}]*display: inline; margin: 0;"));
  });

  it("opens More information on a line of its own, below the title, whatever the length of its text", () => {
    expect(css).toContain(".pub-label-line > .pub-more[open] { flex-basis: 100%; }");
  });

  it("lines the controls of one row up: two subgrid rows (head and body) from 640px, for plain question rows only", () => {
    expect(css).toMatch(/@supports \(grid-template-rows: subgrid\) \{\s*@container pub-form \(min-width: 640px\)/);
    expect(css).toMatch(/> div\.pub-cell:not\(\[hidden\]\):has\(> \.pub-row:not\(\.pub-row-inline\)\) \{[^}]*display: grid;[^}]*grid-template-rows: subgrid;/);
    expect(css).toMatch(/> \.pub-head \{ grid-row: 1;/);
    expect(css).toMatch(/> \.pub-body \{ grid-row: 2; \}/);
    // Outside that, the head and body add no box, so a narrow page and a choice list beside its label keep their old layout.
    expect(css).toMatch(/\.pub-head,\s*\.pub-body \{ display: contents; \}/);
  });

  it("keeps a question with a show or hide rule in the same rows: its fieldset draws no box and the question takes the width and the two rows", () => {
    expect(css).toMatch(/> fieldset\.pub-rule\.pub-cell:not\(\[hidden\]\):has\(> \.pub-row:not\(\.pub-row-inline\)\) \{ display: contents; \}/);
    expect(css).toMatch(/> fieldset\.pub-rule\.pub-cell:not\(\[hidden\]\) > \.pub-row:not\(\.pub-row-inline\) \{ grid-column: inherit; grid-row: span 2; \}/);
  });

  it("never stacks the Submit row as a column: its buttons take the whole width as a basis, which in a column squashes their height", () => {
    const forms = readFileSync(join(process.cwd(), "src/styles/forms.css"), "utf8");
    expect(forms).toContain(".pub-acts .btn { flex: 1 1 100%;");
    expect(css).not.toContain(".pub-acts");
  });

  it("keeps the closed More information box on a phone as tall as its line, not taller", () => {
    expect(css).toMatch(/@media \(max-width: 760px\) \{[^@]*\.pub-more\[class\*="pub-tint-"\] \{ padding-block: 0; \}/);
  });

  it("lets every other cell (info block, section, choice list beside its label) span both rows, so it does not stretch a neighbour's row", () => {
    expect(css).toMatch(/> \.pub-cell:not\(\[hidden\]\) \{ grid-row: span 2; \}/);
  });
});
