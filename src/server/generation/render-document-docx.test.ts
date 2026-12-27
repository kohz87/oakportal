import JSZip from "jszip";
import { expect, it, vi } from "vitest";
import type { Ctx } from "@/lib/ctx/types";
import { templatePageCss, type PageFont } from "@/lib/templates/template-page-css";

vi.mock("./load-letterhead", () => ({ loadLetterhead: async () => ({ pageMargins: null }) }));
vi.mock("./load-letterhead-chrome", () => ({ loadLetterheadChrome: async () => ({ header: "<p>ZZ head</p>", footer: "" }) }));
vi.mock("./load-page-size", () => ({ loadPageSize: async () => "A4" }));
const { renderDocumentDocx } = await import("./render-document-docx");

// The font named in the letterhead of the Word file for a document of this page.
async function headFont(font: PageFont, pageSize: "A4" | null) {
  const content = "<!doctype html><html><head><style>" + templatePageCss(font) + "</style></head><body><main><p>ZZ</p></main></body></html>";
  const zip = await JSZip.loadAsync(await renderDocumentDocx({} as Ctx, { title: "ZZ", content, templateId: null, pageSize, useLetterhead: true }));
  return /w:ascii="([^"]*)"/.exec(await zip.file("word/header1.xml")!.async("string"))?.[1] ?? null;
}

// Regression: it was in the font of the text, Georgia, while the screen and the PDF have it in Arial (band-font.ts).
it("the letterhead of the Word file has the font it has in the PDF, and an older document keeps the one it had", async () => {
  expect(await headFont("gelasio", "A4")).toBe("Arial");
  expect(await headFont({ font: "times", sizePt: 11, lineHeight: 1.15, afterPt: 6 }, "A4")).toBe("Times New Roman");
  expect(await headFont("gelasio", null)).toBeNull();
  expect(await headFont("georgia", "A4")).toBeNull();
});
