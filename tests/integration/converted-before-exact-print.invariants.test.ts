import JSZip from "jszip";
import { beforeAll, describe, expect, it } from "vitest";
import { readPdfLines } from "../../scripts/migration/convert-word/read-pdf-lines";
import { buildDocx } from "@/lib/docx/build-docx";
import { htmlToPdf } from "@/lib/pdf/html-to-pdf";
import { pageFontOf } from "@/lib/templates/page-font-of";
import { renderTemplateHtml } from "@/lib/templates/render-template-html";
import { readEditableHtml } from "@/server/generation/read-editable-html";
import { canPrintBoth } from "../helpers/can-print-both";
import { convertSample } from "../helpers/convert-sample";
import { BEFORE_EXACT, knowsPrintBeforeFonts } from "../helpers/knows-print-before-fonts";
import { loadPrintBeforeFonts, type PrintBeforeFonts } from "../helpers/load-print-before-fonts";
import { printableWord } from "../helpers/printable-word";
import { wordPrintBodies } from "../helpers/word-print-bodies";

// A converted template as the converter wrote it before: without what it says since.
const asBefore = <T>(value: T): T => JSON.parse(JSON.stringify(value, (key, one: unknown) => ((key === "exact" && one === true) || (key === "lines" && one === "word") || key === "place" ? undefined : one))) as T;
const MARGINS = { top: 25.4, right: 25.4, bottom: 25.4, left: 25.4 };

async function partsOf(bytes: Uint8Array) {
  const zip = await JSZip.loadAsync(bytes);
  const names = Object.keys(zip.files).filter((name) => !zip.files[name]!.dir && name !== "docProps/core.xml").sort();
  return Promise.all(names.map(async (name) => [name, await zip.file(name)!.async("string")]));
}

// The templates that are in use, held against the code that made their print.
describe.runIf(knowsPrintBeforeFonts(BEFORE_EXACT))("a template converted before cells printed to the point", () => {
  let was: PrintBeforeFonts;
  const bodies = Object.entries(wordPrintBodies());
  beforeAll(async () => {
    was = await loadPrintBeforeFonts(BEFORE_EXACT);
  }, 60_000);
  const made = async ({ body, ...parts }: (typeof bodies)[number][1]) => {
    const { doc } = await convertSample(await printableWord(body, parts));
    return { contentJson: asBefore(doc), data: { "repeat.directors": [{ key: "1", values: { "director.name": "ZZ Ang" } }] }, partials: [] };
  };

  it.each(bodies)("prints the same page and Word file, byte for byte: %s", async (_name, one) => {
    const input = await made(one);
    const [now, then] = [renderTemplateHtml(input), was.renderTemplateHtml(input)];
    expect(now).toBe(then);
    const word = { title: "ZZ", pageSize: "A4" as const, margins: MARGINS, headerHtml: "", footerHtml: "" };
    expect(await partsOf(await buildDocx({ ...word, bodyHtml: readEditableHtml(now), pageFont: pageFontOf(now) }))).toEqual(await partsOf(await was.buildDocx({ ...word, bodyHtml: was.readEditableHtml(then), pageFont: was.pageFontOf(then) })));
  });

  it.runIf(canPrintBoth())("prints the same PDF, every letter in its place", async () => {
    for (const name of ["justified text of a new file", "a label, a tab and its value", "tables without lines and cut at rows that repeat", "cells that reach down over rows"]) {
      const html = renderTemplateHtml(await made(wordPrintBodies()[name]!));
      const [now, then] = [await htmlToPdf({ html, pageSize: "A4", margins: MARGINS }), await was.htmlToPdf({ html, pageSize: "A4", margins: MARGINS })];
      expect([name, await readPdfLines(now)]).toEqual([name, await readPdfLines(then)]);
    }
  }, 60_000);
});
