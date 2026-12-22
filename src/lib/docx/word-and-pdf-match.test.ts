import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import JSZip from "jszip";
import { PDFDict, PDFDocument, PDFName } from "pdf-lib";
import { describe, expect, it } from "vitest";
import { chromePath } from "@/lib/pdf/chrome-path";
import { convertDocxToPdf } from "@/lib/pdf/convert-docx-to-pdf";
import { htmlToPdf } from "@/lib/pdf/html-to-pdf";
import { renderTemplateHtml } from "@/lib/templates/render-template-html";
import { newSectionAttrs } from "@/lib/templates/sections/new-section-attrs";
import type { SectionAttrs } from "@/lib/templates/sections/oak-node-schemas";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { readEditableHtml } from "@/server/generation/read-editable-html";
import { buildDocx } from "./build-docx";

// The real Chrome and LibreOffice: skipped where one of them is not installed.
const ready = existsSync(chromePath()) && spawnSync("soffice", ["--version"]).status === 0;
const MARGINS = { top: 25, right: 20, bottom: 25, left: 20 };

const text = (value: string, ...marks: string[]): TiptapNode => ({ type: "text", text: value, marks: marks.map((type) => ({ type })) });
const para = (...content: TiptapNode[]): TiptapNode => ({ type: "paragraph", content });
const heading = (value: string): TiptapNode => ({ type: "heading", attrs: { level: 2 }, content: [text(value)] });
const list = (type: string, ...items: TiptapNode[][]): TiptapNode => ({ type, content: items.map((content) => ({ type: "listItem", content })) });
const ref = (sectionId: string): TiptapNode => ({ type: "oakRef", attrs: { sectionId } });
const cell = (value: string): TiptapNode => ({ type: "tableCell", content: [para(text(value))] });
const section = (id: string, attrs: Partial<SectionAttrs>, ...content: TiptapNode[]): TiptapNode => ({ type: "oakSection", attrs: { ...newSectionAttrs(id, id, "on"), ...attrs }, content });

const clauses = list(
  "orderedList",
  [para(text("That the bank account be opened with ZZ Bank, and that every director named in this resolution may sign for it alone or together with "), text("any other", "bold"), text(" director."))],
  [para(text("That the following be sent:")), list("orderedList", [para(text("the form"))], [para(text("a copy of clause ")), list("bulletList", [para(text("in English"))])])],
);
const DOCS: Record<string, TiptapNode> = {
  "numbered sections, clauses and references": { type: "doc", content: [
    { type: "heading", attrs: { level: 1, textAlign: "center" }, content: [text("ZZ UX TEST resolutions")] },
    section("bank", { numbered: true }, heading("Bank account"), clauses, para(text("Signed under clause "), ref("file"), text(" & "), ref("bank"), text(".", "italic"))),
    section("off", { numbered: true, use: "off" }, heading("Never printed"), clauses),
    section("file", { numbered: true, pageBreakBefore: true }, heading("Filing"), clauses, list("orderedList", [para(text("That it be filed, see "), ref("off"))])),
  ] },
  "a page break before a list, a table and plain text": { type: "doc", content: [
    section("first", { pageBreakBefore: true }, para(text("The first page has nothing before it."))),
    section("list", { pageBreakBefore: true }, list("bulletList", [para(text("One dot"))], [para(text("Two dots"))])),
    section("table", { pageBreakBefore: true, numbered: true }, { type: "table", content: [{ type: "tableRow", content: [cell("Name"), cell("Shares")] }] }, para(text("After the table"))),
    section("clauses", { pageBreakBefore: true, numbered: true }, list("orderedList", [para(text("Only a clause"))])),
  ] },
  "no sections at all": { type: "doc", content: [heading("Plain"), para(text("Dear "), text("{{company.name}}", "bold")), list("orderedList", [para(text("First"))], [para(text("Second"))])] },
};

// The words of each page, in order. Bullets differ in shape between the two programs, so they are left out.
async function pageWords(pdf: Uint8Array): Promise<string[]> {
  const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
  const doc = await pdfjs.getDocument({ data: new Uint8Array(pdf), useSystemFonts: false, verbosity: 0 }).promise;
  const pages: string[] = [];
  for (let n = 1; n <= doc.numPages; n++) {
    const { items } = await (await doc.getPage(n)).getTextContent();
    pages.push(items.map((item) => ("str" in item ? item.str + (item.hasEOL ? " " : "") : "")).join("").replace(/[•◦▪●○■\uF000-\uF0FF]/g, "").replace(/\s+/g, ""));
  }
  return pages;
}

describe.skipIf(!ready)("the PDF and the Word file of one document", () => {
  it.each(Object.entries(DOCS))("have the same words in the same order on the same pages: %s", async (_name, contentJson) => {
    const html = renderTemplateHtml({ contentJson, data: { company: { name: "ZZ Kopi" } }, partials: [] });
    const [pdf, word] = await Promise.all([
      htmlToPdf({ html, pageSize: "A4", margins: MARGINS }),
      buildDocx({ title: "ZZ UX TEST", bodyHtml: readEditableHtml(html), pageSize: "A4", margins: MARGINS, headerHtml: "", footerHtml: "" }).then((bytes) => convertDocxToPdf(bytes)),
    ]);
    if (word.kind !== "pdf") throw new Error("LibreOffice made no PDF.");
    const printed = await pageWords(pdf);
    expect(await pageWords(word.bytes)).toEqual(printed);
    const breaks = (contentJson.content ?? []).filter((node, i) => i > 0 && (node.attrs as Partial<SectionAttrs> | undefined)?.pageBreakBefore);
    expect(printed).toHaveLength(1 + breaks.length);
  }, 120_000);

  it("prints in the bundled font, and an older document in the font it had", async () => {
    const page = renderTemplateHtml({ contentJson: { type: "doc", content: [para(text("ZZ upright "), text("ZZ slanted", "italic"))] }, data: {}, partials: [] });
    const fontsOf = async (html: string) => {
      const pdf = await PDFDocument.load(await htmlToPdf({ html, pageSize: "A4", margins: MARGINS }));
      return pdf.context.enumerateIndirectObjects().flatMap(([, object]) => (object instanceof PDFDict && object.has(PDFName.of("FontFile2")) ? [String(object.get(PDFName.of("FontName")))] : [])).sort();
    };
    const names = await fontsOf(page);
    expect(names).toHaveLength(2);
    expect(names.every((name) => name.includes("Gelasio"))).toBe(true);
    expect(names.some((name) => name.includes("Italic"))).toBe(true);
    expect((await fontsOf(page.replace("Gelasio,", ""))).join(" ")).not.toContain("Gelasio");
  }, 120_000);

  it("keep a signature block on one page: it moves over whole, and the text before it stays", async () => {
    const filler = (lines: number) => Array.from({ length: lines }, (_, i) => "<p>Line " + i + "</p>").join("");
    const block = '<div style="break-inside:avoid"><p>Signed by</p><table><tbody><tr><td>ZZ Mei</td></tr><tr><td>Director</td></tr></tbody></table><p>Dated</p></div><p>After</p>';
    const pagesOf = async (body: string) => {
      const word = await convertDocxToPdf(await buildDocx({ title: "ZZ", bodyHtml: body, pageSize: "A4", margins: MARGINS, headerHtml: "", footerHtml: "" }));
      if (word.kind !== "pdf") throw new Error("LibreOffice made no PDF.");
      const pdf = await htmlToPdf({ html: "<!doctype html><style>body{margin:0;font:11pt/1.5 Georgia}p{margin:0 0 8pt}td{padding:4pt 6pt}</style>" + body, pageSize: "A4", margins: MARGINS });
      return [await pageWords(pdf), await pageWords(word.bytes)];
    };
    // Enough text above to reach the foot of the page at different points; without the style, at least one of them splits the block.
    const isWhole = (pages: string[]) => pages.some((page) => page.includes("SignedbyZZMeiDirectorDated"));
    const results = await Promise.all([24, 25, 26].map(async (lines) => [await pagesOf(filler(lines) + block), await pagesOf(filler(lines) + block.replace("break-inside:avoid", ""))] as const));
    for (const program of [0, 1]) {
      expect(results.every(([kept]) => isWhole(kept[program]!))).toBe(true);
      expect(results.every(([, loose]) => isWhole(loose[program]!))).toBe(false);
    }
  }, 120_000);

  it("the words that lead to a signature block go to the next page with it, in both", async () => {
    const sign: TiptapNode = { type: "oakSignature", attrs: { role: "Director", fields: ["signature", "name", "date"] } };
    // From a page with room for everything to one where the block no longer fits.
    const results = await Promise.all([24, 26, 28].map(async (lines) => {
      const contentJson = { type: "doc", content: [...Array.from({ length: lines }, (_, i) => para(text("Line " + i))), para(text("ZZ I agree.")), sign] };
      const html = renderTemplateHtml({ contentJson, data: {}, partials: [] });
      const [pdf, word] = await Promise.all([htmlToPdf({ html, pageSize: "A4", margins: MARGINS }), buildDocx({ title: "ZZ", bodyHtml: readEditableHtml(html), pageSize: "A4", margins: MARGINS, headerHtml: "", footerHtml: "" }).then((bytes) => convertDocxToPdf(bytes))]);
      if (word.kind !== "pdf") throw new Error("LibreOffice made no PDF.");
      return [await pageWords(pdf), await pageWords(word.bytes)];
    }));
    for (const pages of results.flat()) expect(pages.find((page) => page.includes("ZZIagree."))).toContain("Director");
    expect(results.some(([pdf]) => pdf!.length === 2)).toBe(true);
  }, 120_000);

  it("writes a clause as a hanging paragraph with its number as text, a tab and a page break", async () => {
    const html = renderTemplateHtml({ contentJson: { type: "doc", content: [section("a", { numbered: true, pageBreakBefore: true }, list("orderedList", [para(text("ZZ clause")), list("bulletList", [para(text("dot"))])]))] }, data: {}, partials: [] });
    const bytes = await buildDocx({ title: "ZZ", bodyHtml: readEditableHtml(html), pageSize: "A4", margins: MARGINS, headerHtml: "", footerHtml: "" });
    const xml = (await (await JSZip.loadAsync(bytes)).file("word/document.xml")?.async("string")) ?? "";
    expect(xml).toMatch(/<w:pageBreakBefore\/>.*<w:ind w:left="720" w:hanging="720"\/>.*<w:t[^>]*>1\.1<\/w:t><w:tab\/>.*ZZ clause/);
    expect(xml).toContain('<w:ind w:left="1260" w:hanging="360"/>');
  });
});
