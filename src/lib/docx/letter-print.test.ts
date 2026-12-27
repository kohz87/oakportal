import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { chromePath } from "@/lib/pdf/chrome-path";
import { convertDocxToPdf } from "@/lib/pdf/convert-docx-to-pdf";
import { htmlToPdf } from "@/lib/pdf/html-to-pdf";
import { pageFontOf } from "@/lib/templates/page-font-of";
import { renderTemplateHtml } from "@/lib/templates/render-template-html";
import { stampLetter } from "@/lib/templates/letter/stamp-letter";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { readEditableHtml } from "@/server/generation/read-editable-html";
import { readPdfFonts } from "../../../tests/helpers/read-pdf-fonts";
import { withoutInstalledFonts } from "../../../tests/helpers/without-installed-fonts";
import { buildDocx } from "./build-docx";

// The real Chrome and LibreOffice: skipped where one of them is not installed.
const ready = existsSync(chromePath()) && spawnSync("soffice", ["--version"]).status === 0;
const FORMAT = { pageSize: "A4" as const, margins: { top: 25, right: 20, bottom: 25, left: 20 } };
const LINE = "ZZ the directors resolved that the company open an account with the bank named here and that any one of them may sign for it. ";
const text = (value: string, fontFamily: string | null = null, fontSize: string | null = null): TiptapNode => ({ type: "text", text: value, ...(fontFamily || fontSize ? { marks: [{ type: "textStyle", attrs: { fontFamily, fontSize } }] } : {}) });
const para = (...content: TiptapNode[]): TiptapNode => ({ type: "paragraph", content });
const page = (sizePt: number, lineHeight: number, afterPt: number) => ({ page: { font: "arial", sizePt, lineHeight, afterPt } });

// The PDF is made as on a server without these fonts installed, so what it shows went with the page; LibreOffice, which only stands in for Word here,
// takes them from this machine.
async function printBoth(docs: readonly TiptapNode[]) {
  const pages = docs.map((contentJson) => renderTemplateHtml({ contentJson: stampLetter(contentJson, "now"), data: {}, partials: [] }));
  const pdfs = await withoutInstalledFonts(() => Promise.all(pages.map((html) => htmlToPdf({ html, ...FORMAT }))));
  return Promise.all(pages.map(async (html, i) => {
    const word = await convertDocxToPdf(await buildDocx({ title: "ZZ", bodyHtml: readEditableHtml(html), pageFont: pageFontOf(html), follows: true, ...FORMAT, headerHtml: "", footerHtml: "" }));
    if (word.kind !== "pdf") throw new Error("LibreOffice made no PDF.");
    return { pdf: await readPdfFonts(pdfs[i]!), word: await readPdfFonts(word.bytes) };
  }));
}

// How far to the right the words of each line of the first page reach, from the top.
async function lineEnds(bytes: Uint8Array): Promise<number[]> {
  const { getDocument } = await import("pdfjs-dist/legacy/build/pdf.mjs");
  const { items } = await (await (await getDocument({ data: new Uint8Array(bytes), verbosity: 0 }).promise).getPage(1)).getTextContent();
  const ends = new Map<number, number>();
  for (const item of items) if ("str" in item && item.str.trim() !== "") ends.set(Math.round(item.transform[5] as number), Math.max(ends.get(Math.round(item.transform[5] as number)) ?? 0, (item.transform[4] as number) + item.width));
  return [...ends].sort(([a], [b]) => b - a).map(([, end]) => end);
}

describe.skipIf(!ready)("a justified answer of several lines", () => {
  const several = { type: "paragraph", attrs: { textAlign: "justify" }, content: [text("ZZ one short line"), { type: "hardBreak" }, text(LINE.repeat(2)), { type: "hardBreak" }, text("ZZ the last one")] };
  const printed = async (attrs: Record<string, unknown>) => {
    const html = renderTemplateHtml({ contentJson: stampLetter({ type: "doc", attrs, content: [several] }, "now"), data: {}, partials: [] });
    const word = await convertDocxToPdf(await buildDocx({ title: "ZZ", bodyHtml: readEditableHtml(html), pageFont: pageFontOf(html), follows: true, ...FORMAT, headerHtml: "", footerHtml: "" }));
    if (word.kind !== "pdf") throw new Error("LibreOffice made no PDF.");
    return [await lineEnds(await htmlToPdf({ html, ...FORMAT })), await lineEnds(word.bytes)];
  };

  // Regression: Word stretched each line before a line break over the whole width.
  it("keeps its short lines short in the PDF and the Word file; a template from Word has them as wide as its file had, in both", async () => {
    const { page: own } = page(10, 1.15, 0);
    for (const [attrs, isWide] of [[{}, false], [{ page: own }, false], [{ page: { ...own, justify: "word" } }, true], [{ page: { ...own, justify: "word2013" } }, true]] as const) {
      for (const ends of await printed(attrs)) {
        // Of A4 with margins of 20 mm: the text reaches from 57 to 539 points.
        expect(ends[0]! > 500).toBe(isWide);
        expect(ends[1]!).toBeGreaterThan(500);
        expect(ends.at(-1)!).toBeLessThan(300);
      }
    }
  }, 120_000);
});

describe.skipIf(!ready)("a document in Arial with some words in Times New Roman", () => {
  it("prints in the bundled fonts, in the PDF and the Word file", async () => {
    const [printed] = await printBoth([{ type: "doc", attrs: page(10, 1.15, 0), content: [para(text("ZZ plain "), text("other", "times", "20pt"))] }]);
    expect(printed!.pdf.fonts).toEqual(["LiberationSans", "LiberationSerif"]);
    expect(printed!.word.fonts).toEqual(["LiberationSans", "LiberationSerif"]);
  }, 60_000);

  it("fills the same number of pages in both, whatever its spacing and sizes", async () => {
    const texts = (count: number, ...mark: (string | null)[]) => Array.from({ length: count }, () => para(text(LINE.repeat(3), ...mark)));
    const docs = [
      { type: "doc", attrs: page(10, 1.15, 0), content: texts(47) },
      { type: "doc", attrs: page(12, 1.5, 8), content: texts(30) },
      { type: "doc", attrs: page(10, 1.15, 6), content: texts(28, "times", "14pt") },
    ];
    const printed = await printBoth(docs);
    expect(printed.map(({ word }) => word.pages)).toEqual(printed.map(({ pdf }) => pdf.pages));
    expect(printed.every(({ pdf }) => pdf.pages > 1)).toBe(true);
  }, 100_000);
});
