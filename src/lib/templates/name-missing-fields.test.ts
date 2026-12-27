import { describe, expect, it } from "vitest";
import { nameMissingFields } from "./name-missing-fields";
import { renderTemplateBody } from "./render-template-body";
import type { TiptapNode } from "./tiptap-types";

const text = (words: string, date: string | null = null) => ({ type: "text", text: words, marks: [{ type: "bold" }, ...(date ? [{ type: "fieldLook", attrs: { date, letterCase: null, paragraphs: false } }] : [])] });
const words = (html: string) => html.replace(/<[^>]*>/g, "");

describe("nameMissingFields", () => {
  it("names a gap in plain words and touches nothing else", () => {
    const html = nameMissingFields('<p><span class="tpl-missing">{{newDirector.name}}</span> {{meetingDate}} <span class="tpl-missing">ZZ</span></p>');
    expect(html).toMatch(/^<p><span style="background:#DCFCE7[^"]*">New director name<\/span> \{\{meetingDate\}\} <span class="tpl-missing">ZZ<\/span><\/p>$/);
  });

  it("a preview shows the looks of one date apart, inside the letters around it; a document keeps the codes", () => {
    const doc: TiptapNode = { type: "doc", content: [{ type: "paragraph", content: [text("Dated this "), text("{{resolutionDate}}", "d"), text(" day of "), text("{{resolutionDate}}", "MMMM"), text(", "), text("{{resolutionDate}}", "yyyy")] }] };
    const preview = renderTemplateBody(doc, {}, new Map(), "preview", {}, undefined, true);
    expect(words(preview)).toBe("Dated this Resolution date (25) day of Resolution date (December), Resolution date (2026)");
    expect(preview).toContain('<strong><span style="background:#DCFCE7');
    // By the name somebody gave the field.
    const named = { ...doc, attrs: { fields: [{ key: "resolutionDate", label: "Day of the loan", type: "date" }] } };
    expect(words(renderTemplateBody(named, {}, new Map(), "preview", {}, undefined, true))).toContain("this Day of the loan (25)");
    expect(words(renderTemplateBody(doc, {}, new Map(), "preview"))).toBe("Dated this {{resolutionDate}} day of {{resolutionDate}}, {{resolutionDate}}");
  });
});
