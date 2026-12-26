import { describe, expect, it } from "vitest";
import { renderTemplateBody } from "./render-template-body";
import type { PartialMap } from "./render-types";
import type { TiptapNode } from "./tiptap-types";

const NO_PARTIALS: PartialMap = new Map();

function para(text: string, marks?: TiptapNode["marks"]): TiptapNode {
  return { type: "paragraph", content: [{ type: "text", text, ...(marks ? { marks } : {}) }] };
}

function doc(...content: TiptapNode[]): TiptapNode {
  return { type: "doc", content };
}

describe("renderTemplateBody", () => {
  it("escapes markup in text and in resolved values", () => {
    const out = renderTemplateBody(doc(para("<script>alert(1)</script>")), {}, NO_PARTIALS, "preview");
    expect(out).toContain("&lt;script&gt;alert(1)&lt;/script&gt;");
    expect(out).not.toContain("<script>");
    const withValue = renderTemplateBody(doc(para("Name: {{company.name}}")), { "company.name": "<b>Kopi</b>" }, NO_PARTIALS, "preview");
    expect(withValue).toBe("<p>Name: &lt;b&gt;Kopi&lt;/b&gt;</p>");
  });

  it("resolves flat keys and nested objects", () => {
    const flat = renderTemplateBody(doc(para("{{company.name}}")), { "company.name": "Kopi Lane Holdings" }, NO_PARTIALS, "preview");
    const nested = renderTemplateBody(doc(para("{{company.name}}")), { company: { name: "Kopi Lane Holdings" } }, NO_PARTIALS, "preview");
    expect(flat).toBe("<p>Kopi Lane Holdings</p>");
    expect(nested).toBe("<p>Kopi Lane Holdings</p>");
  });

  it("marks a missing value instead of leaving a blank", () => {
    const out = renderTemplateBody(doc(para("UEN {{company.uen}}")), {}, NO_PARTIALS, "preview");
    expect(out).toBe('<p>UEN <span class="tpl-missing">{{company.uen}}</span></p>');
  });

  it("fills a token inside a bold mark", () => {
    const out = renderTemplateBody(doc(para("{{officer.name}}", [{ type: "bold" }])), {}, NO_PARTIALS, "source");
    expect(out).toBe("<p><strong>{{officer.name}}</strong></p>");
    const filled = renderTemplateBody(doc(para("{{today}}", [{ type: "bold" }])), { today: "1 Dec 2026" }, NO_PARTIALS, "preview");
    expect(filled).toBe("<p><strong>1 Dec 2026</strong></p>");
  });

  it("keeps tokens as written in source mode and skips expansion", () => {
    const blocks = doc(para("{{> sow}}"), para("{{company.name}}"));
    const out = renderTemplateBody(blocks, { "company.name": "X" }, new Map([["sow", para("SOW")]]), "source");
    expect(out).toBe("<p>{{&gt; sow}}</p>\n<p>{{company.name}}</p>");
  });

  it("expands a partial in place with the same data", () => {
    const partials: PartialMap = new Map([["sow", doc(para("Scope for {{company.name}}"))]]);
    const out = renderTemplateBody(doc(para("{{> sow}}")), { "company.name": "Harbourline Logistics" }, partials, "preview");
    expect(out).toBe("<p>Scope for Harbourline Logistics</p>");
  });

  it("shows a notice for a partial that refers to itself", () => {
    const partials: PartialMap = new Map([["loop", doc(para("again"), para("{{> loop}}"))]]);
    const out = renderTemplateBody(doc(para("{{> loop}}")), {}, partials, "preview");
    expect(out).toContain("[section inside itself: loop]");
    expect(out.match(/again/g)).toHaveLength(1);
  });

  it("shows a notice for a missing section", () => {
    const out = renderTemplateBody(doc(para("{{> nowhere}}")), {}, NO_PARTIALS, "preview");
    expect(out).toBe("<p>[missing section: nowhere]</p>");
  });

  it("repeats a block once per item and uses the alias", () => {
    const data = { officers: [{ name: "Mei Ling Tan" }, { name: "Joyce Lee" }] };
    const out = renderTemplateBody(
      doc(para("{{#each officers as officer}}"), para("{{officer.name}}"), para("{{/each}}")),
      data,
      NO_PARTIALS,
      "preview",
    );
    expect(out).toBe("<p>Mei Ling Tan</p>\n<p>Joyce Lee</p>");
  });

  it("renders nothing for a repeat block with zero items", () => {
    const out = renderTemplateBody(
      doc(para("Before"), para("{{#each officers as officer}}"), para("{{officer.name}}"), para("{{/each}}"), para("After")),
      { officers: [] },
      NO_PARTIALS,
      "preview",
    );
    expect(out).toBe("<p>Before</p>\n<p>After</p>");
  });

  it("does not render a link with an unsafe scheme", () => {
    const link: TiptapNode = {
      type: "paragraph",
      content: [{ type: "text", text: "click", marks: [{ type: "link", attrs: { href: "javascript:alert(1)" } }] }],
    };
    expect(renderTemplateBody(doc(link), {}, NO_PARTIALS, "preview")).toBe("<p>click</p>");
  });

  it("renders text alignment and a table with spans", () => {
    const table: TiptapNode = {
      type: "table",
      content: [
        {
          type: "tableRow",
          content: [
            { type: "tableHeader", attrs: { colspan: 2 }, content: [para("Item")] },
          ],
        },
        { type: "tableRow", content: [{ type: "tableCell", content: [para("A")] }, { type: "tableCell", content: [para("B")] }] },
      ],
    };
    const centred: TiptapNode = { type: "paragraph", attrs: { textAlign: "center" }, content: [{ type: "text", text: "Title" }] };
    const out = renderTemplateBody(doc(centred, table), {}, NO_PARTIALS, "preview");
    expect(out).toContain('<p style="text-align:center">Title</p>');
    expect(out).toContain('<th colspan="2"><p>Item</p></th>');
    expect(out).toContain('<table class="tpl-table"><tbody>');
  });
});
