import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { templatePageCss } from "@/lib/templates/template-page-css";

const css = (name: string) => readFileSync(join(process.cwd(), "src/styles", name + ".css"), "utf8");

// Faults found when the document generation was used in a browser on 23 December 2026. These read the rules; a browser measures the sizes.
describe("the screens of document generation", () => {
  const paper = css("templates");
  // What the paper has for a template without a font of its own: each value falls back to the default.
  const plain = paper.replace(/var\(--doc-[a-z\d]+,([\d.]+(?:pt)?)\)/g, "$1");

  it("the paper of an editor has the font, the figures and the heading sizes of the printed page", () => {
    const page = templatePageCss("gelasio");
    expect(/\.tpl-paper\{[^}]*\}/.exec(paper)![0]).toMatch(/var\(--font-gelasio\).*font-variant-numeric:lining-nums/);
    expect(page).toMatch(/Gelasio.*font-variant-numeric:lining-nums/);
    for (const heading of ["h1", "h2", "h3"]) {
      const rule = new RegExp(heading + "\\{(font-size:[^}]*)\\}").exec(page)![1]!;
      expect(plain).toContain(".tpl-paper .ProseMirror " + heading + "{" + rule + "}");
    }
    expect(paper).toContain(".tpl-paper .ProseMirror :is(h1,h2,h3){font-family:inherit;font-weight:700");
  });

  it("an older document keeps the figures it was printed with", () => {
    expect(templatePageCss("georgia")).not.toContain("lining-nums");
  });

  it("a document with nothing to tick or ask takes the full width, with no switch on a phone", () => {
    expect(paper).toContain(".tpl-two:has(>.tpl-side:empty){grid-template-columns:minmax(0,1fr)}");
    expect(paper).toContain(".tpl-two:has(>.tpl-side:empty)>:is(.tpl-view,.tpl-side){display:none}");
  });

  it("the last card beside a long document keeps its own height", () => {
    expect(css("documents")).toContain(".gen-main+.side-col>.card:last-child{flex:0 0 auto}");
  });

  it("a value from the company record shows in full, its row wraps on a phone, and only there a picked company links to its details", () => {
    expect(css("documents")).toContain(".li .a>span.rec-value{display:block;-webkit-line-clamp:none;overflow:visible}");
    expect(css("documents")).toContain(".li.rec-row{flex-wrap:wrap}.li.rec-row>.a{flex:1 1 180px}");
    expect(css("documents")).toMatch(/\.wiz-pick-more\{display:none[^\n]*\n@media\(max-width:959\.98px\),\(max-height:560px\)\{\.wiz-pick-more\{display:block\}\}/);
  });

  it("the editor's toolbar is one row that scrolls on a phone, with its menus over the page", () => {
    expect(paper).toMatch(/@media \(max-width:600px\)\{\.tpl-toolbar:not\(\.tpl-toolbar-flat\)\{flex-wrap:nowrap;overflow-x:auto/);
    expect(paper).toMatch(/\.tpl-pop-list\{position:fixed/);
  });

  it("the new template stays in view beside the list on a wide screen only", () => {
    expect(paper).toMatch(/@media \(min-width:1101px\)\{\.tpl-even>\.tpl-editor\{position:sticky/);
  });

  it("Back alone takes no row of its own on a phone", () => {
    expect(css("floating-bar")).toContain(".floatbar-start:not(:has(.floatbar-hint)) ~ .floatbar-end { flex: 1 1 auto; }");
  });
});
