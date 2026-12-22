import { describe, expect, it } from "vitest";
import { embedPageFont } from "@/lib/pdf/embed-page-font";
import { wrapDocumentHtml } from "@/server/generation/wrap-document-html";
import { pageFontOf } from "./page-font-of";
import { renderTemplateHtml } from "./render-template-html";

describe("the font of a printed document", () => {
  it("is the bundled one for new documents, and stays what it was through an edit", () => {
    const made = renderTemplateHtml({ contentJson: { type: "doc", content: [] }, data: {}, partials: [] });
    expect(pageFontOf(made)).toBe("gelasio");
    expect(pageFontOf(wrapDocumentHtml("<p>ZZ</p>", pageFontOf(made)))).toBe("gelasio");
    // A document from before, also one whose text names the font, and imported text with no page around it.
    for (const old of [wrapDocumentHtml("<p>Gelasio &lt;style&gt;Gelasio</p>"), "<p>Gelasio</p>", ""]) {
      expect(pageFontOf(old)).toBe("georgia");
      expect(embedPageFont(old)).toBe(old);
    }
  });

  it("goes into the page only for the printer, in each of its four looks", () => {
    const page = wrapDocumentHtml("<p>ZZ</p>", "gelasio");
    expect(page.length).toBeLessThan(2000);
    expect(embedPageFont(page).match(/@font-face\{font-family:Gelasio/g)).toHaveLength(4);
  });
});
