import { createHash } from "node:crypto";
import JSZip from "jszip";
import { describe, expect, it } from "vitest";
import { buildDocx } from "@/lib/docx/build-docx";
import { htmlBand } from "@/lib/pdf/html-band";
import { pageFontOf } from "@/lib/templates/page-font-of";
import { renderTemplateHtml } from "@/lib/templates/render-template-html";
import { sanitizeTemplateHtml } from "@/lib/templates/sanitize-template-html";
import { templatePageCss } from "@/lib/templates/template-page-css";
import { editedDocumentHtml } from "@/server/generation/edited-document-html";
import { wrapDocumentHtml } from "@/server/generation/wrap-document-html";
import { wrapMark } from "@/lib/templates/wrap-mark";
import { headingSizes } from "./heading-sizes";
import { ownPageLetter } from "./own-page-letter";
import { DEFAULT_LETTER } from "./page-letter";
import { stampLetter } from "./stamp-letter";

// What was printed before templates could have a font. These texts were written by the code from before; they must never be changed to fit new code.
const REST =
  "h1{font-size:16pt;margin:0 0 8pt}h2{font-size:13pt;margin:12pt 0 6pt}h3{font-size:12pt;margin:10pt 0 4pt}p{margin:0 0 8pt}KEEPul,ol{margin:0 0 8pt;padding-left:22pt}blockquote{margin:0 0 8pt 16pt;color:#444}" +
  "pre{white-space:pre-wrap;font-family:monospace}table.tpl-table{width:100%;border-collapse:collapse;margin:0 0 8pt}table.tpl-table td,table.tpl-table th{border:1px solid #999;padding:4pt 6pt;vertical-align:top}" +
  ".tpl-missing{background:#fde68a;color:#7c2d12;border-radius:3px;padding:0 2px}";
const GEORGIA = 'body{margin:0;font:11pt/1.5 Georgia,"Times New Roman",serif;color:#1a1a1a}' + REST.replace("KEEP", "");
const GELASIO = 'body{margin:0;font:11pt/1.5 Gelasio,Georgia,"Times New Roman",serif;color:#1a1a1a;font-variant-numeric:lining-nums}' + REST.replace("KEEP", 'p:has(+div[style*="break-inside:avoid"]){break-after:avoid}');

describe("documents and templates from before there were fonts to choose", () => {
  it("have the page styles they had, letter for letter", () => {
    expect(templatePageCss("georgia")).toBe(GEORGIA);
    expect(templatePageCss("gelasio")).toBe(GELASIO);
    expect(headingSizes(11)).toEqual([16, 13, 12]);
    expect(ownPageLetter(DEFAULT_LETTER)).toBeNull();
    for (const [css, font] of [[GEORGIA, "georgia"], [GELASIO, "gelasio"]]) expect(pageFontOf("<html><style>" + css + "</style><body>")).toBe(font);
  });

  it("have the letterhead band they had", () => {
    expect(htmlBand("ZZ", { left: 20, right: 15 })).toBe('<div style="width:100%;font-size:9px;padding:0 15mm 0 20mm;box-sizing:border-box;color:#333">ZZ</div>');
    expect(htmlBand("ZZ", null)).toBe('<div style="width:100%;font-size:9px;padding:0 20px;color:#333">ZZ</div>');
  });

  it("print a size or colour pasted then as it printed, and nothing new around it", () => {
    const contentJson = { type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text: "ZZ", marks: [{ type: "textStyle", attrs: { color: "#1d4ed8", fontSize: "14px" } }] }] }] };
    expect(renderTemplateHtml({ contentJson, data: {}, partials: [] })).toContain('<main><p><span style="color:#1d4ed8;font-size:14px">ZZ</span></p></main>');
    expect(wrapMark("ZZ", { type: "textStyle", attrs: { color: null, fontSize: "60pt" } })).toBe('<span style="font-size:60pt">ZZ</span>');
    // Half a point, or a size a page cannot name, never printed.
    for (const fontSize of ["10.5pt", "2em"]) {
      const half = { type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text: "ZZ", marks: [{ type: "textStyle", attrs: { color: null, fontSize } }] }] }] };
      expect(renderTemplateHtml({ contentJson: half, data: {}, partials: [] })).toContain("<main><p>ZZ</p></main>");
      expect(renderTemplateHtml({ contentJson: stampLetter(half, "now"), data: {}, partials: [] }).includes("font-size:10.5pt")).toBe(fontSize === "10.5pt");
    }
    const kept = '<p style="text-align:center"><span style="color:#333333;font-size:6pt">ZZ</span></p>';
    expect(sanitizeTemplateHtml(kept)).toBe(kept);
  });

  it("keep their paragraphs as they are when something else in them is edited", () => {
    const old = '<p><span style="font-size:8pt">ZZ small</span></p>';
    const page = wrapDocumentHtml(old + "<p>ZZ</p>", "gelasio", "kept");
    expect(page).not.toContain("oak-letter");
    expect(editedDocumentHtml(page, old + "<p>ZZ edited</p>").content).toBe(page.replace("<p>ZZ</p>", "<p>ZZ edited</p>"));
  });

  it("have the Word file they had, with a letterhead that has a size, and sizes in the text", async () => {
    const bytes = await buildDocx({ title: "ZZ", bodyHtml: '<p><span style="font-size:8pt">ZZ</span></p><ul><li style="color:#333333;font-size:9pt">ZZ</li></ul>', pageSize: "A4", margins: { top: 25, right: 20, bottom: 25, left: 20 }, headerHtml: '<p style="font-size:9pt">ZZ head</p>', footerHtml: '<p style="text-align:center;font-size:8pt">ZZ foot</p>' });
    const zip = await JSZip.loadAsync(bytes);
    const paragraphs = async (part: string) => (await zip.file("word/" + part)!.async("string")).match(/<w:p>.*?<\/w:p>/g);
    const run = (size: number, text: string) => '<w:r><w:rPr><w:sz w:val="' + size + '"/><w:szCs w:val="' + size + '"/></w:rPr><w:t xml:space="preserve">' + text + "</w:t></w:r></w:p>";
    expect(await paragraphs("header1.xml")).toEqual(["<w:p>" + run(18, "ZZ head")]);
    expect(await paragraphs("footer1.xml")).toEqual(['<w:p><w:pPr><w:jc w:val="center"/></w:pPr>' + run(16, "ZZ foot")]);
    expect(await paragraphs("document.xml")).toEqual(["<w:p>" + run(16, "ZZ"), '<w:p><w:pPr><w:pStyle w:val="ListParagraph"/><w:numPr><w:ilvl w:val="0"/><w:numId w:val="2"/></w:numPr></w:pPr><w:r><w:t xml:space="preserve">ZZ</w:t></w:r></w:p>']);
  });

  it("have the Word styles they had", async () => {
    const stylesOf = async (pageFont?: "georgia" | "gelasio") => {
      const bytes = await buildDocx({ title: "ZZ", bodyHtml: "<p>ZZ</p>", pageFont, pageSize: "A4", margins: { top: 25, right: 20, bottom: 25, left: 20 }, headerHtml: "", footerHtml: "" });
      return (await (await JSZip.loadAsync(bytes)).file("word/styles.xml")!.async("string"));
    };
    for (const font of [undefined, "georgia", "gelasio"] as const) expect(createHash("sha256").update(await stylesOf(font)).digest("hex")).toBe("0ac2a6a734caa4312ded8ebc38c7b54b635df1c80e8fd8c29ccbc38e44639dbc");
  });
});
