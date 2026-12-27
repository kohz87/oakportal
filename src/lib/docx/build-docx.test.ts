import JSZip from "jszip";
import { describe, expect, it } from "vitest";
import { makeRealPng } from "../../../tests/integration/helpers/make-real-png";
import { buildDocx } from "./build-docx";

const BODY =
  "<h1>Notice of Annual General Meeting</h1><p>Kopi Lane Holdings Pte. Ltd. gives <strong>notice</strong>, <em>in writing</em> and <u>under seal</u> to every member.</p>" +
  "<ul><li>Receive the accounts</li><li>Re-elect Mei Ling Tan<ol><li>As director</li></ol></li></ul>" +
  '<ol start="3"><li>Third item</li></ol><hr><p style="text-align:center">Signed</p>' +
  '<table class="tpl-table"><tbody><tr><th>Name</th><th>Shares</th></tr><tr><td>Mei Ling Tan</td><td>1,000</td></tr></tbody></table>' +
  '<p>See <a href="https://example.com/terms">the terms</a>.</p><div style="break-before:page"><p>Schedule</p></div>';

async function unzip(bytes: Uint8Array) {
  const zip = await JSZip.loadAsync(bytes);
  const read = async (name: string) => (await zip.file(name)?.async("string")) ?? "";
  return { zip, read };
}

describe("buildDocx", () => {
  it("keeps the words that lead to a signature block with it, and no other paragraph", async () => {
    const body = '<p>ZZ before</p><p>ZZ I agree.</p><div style="break-inside:avoid"><p>ZZ line</p><p>ZZ last</p></div><p>ZZ after</p>';
    const { read } = await unzip(await buildDocx({ title: "ZZ", bodyHtml: body, pageSize: "A4", margins: { top: 25, bottom: 25, left: 20, right: 20 }, headerHtml: "", footerHtml: "" }));
    const kept = [...(await read("word/document.xml")).matchAll(/<w:p>.*?<\/w:p>/gs)].flatMap(([xml]) => (xml.includes("<w:keepNext/>") ? [/ZZ [^<]*/.exec(xml)?.[0]] : []));
    expect(kept).toEqual(["ZZ I agree.", "ZZ line"]);
  });

  it("builds a valid Word file with headings, text styles, lists, a table and a page break", async () => {
    const bytes = await buildDocx({ title: "AGM notice", bodyHtml: BODY, pageSize: "A4", margins: { top: 25, bottom: 25, left: 20, right: 20 }, headerHtml: "", footerHtml: "" });
    const { zip, read } = await unzip(bytes);
    expect(Object.keys(zip.files)).toEqual(expect.arrayContaining(["[Content_Types].xml", "word/document.xml", "word/styles.xml", "word/numbering.xml"]));
    const xml = await read("word/document.xml");
    expect(xml).toContain("Notice of Annual General Meeting");
    expect(xml).toContain('w:val="Heading1"');
    expect(xml).toMatch(/<w:b\/>/);
    expect(xml).toMatch(/<w:i\/>/);
    expect(xml).toMatch(/<w:u /);
    expect(xml).toContain("<w:tbl>");
    expect(xml).toContain("Mei Ling Tan");
    expect(xml).toContain("1,000");
    expect(xml).toMatch(/<w:numPr>/);
    expect(xml).toContain("w:pageBreakBefore");
    expect(xml).toContain("<w:hyperlink");
    expect(xml).toContain('w:w="11906"');
    const numbering = await read("word/numbering.xml");
    expect(numbering).toContain('w:start w:val="3"');
  });

  it("puts the letterhead image in the page header and the text in the footer", async () => {
    const png = Buffer.from(makeRealPng(240, 120)).toString("base64");
    const bytes = await buildDocx({
      title: "Letter",
      bodyHtml: "<p>Dear Mei Ling</p>",
      pageSize: "LETTER",
      margins: { top: 30, bottom: 25, left: 20, right: 20 },
      headerHtml: '<img src="data:image/png;base64,' + png + '" style="max-height:60px;max-width:100%"><br><p>Harbourline Logistics</p>',
      footerHtml: "<p>12 Kopi Lane</p>",
    });
    const { zip, read } = await unzip(bytes);
    const names = Object.keys(zip.files);
    const header = await read(names.find((name) => /word\/header\d*\.xml$/.test(name)) ?? "");
    const footer = await read(names.find((name) => /word\/footer\d*\.xml$/.test(name)) ?? "");
    expect(header).toContain("<w:drawing>");
    expect(header).toContain("Harbourline Logistics");
    expect(footer).toContain("12 Kopi Lane");
    expect(names.some((name) => name.startsWith("word/media/"))).toBe(true);
    expect(await read("word/document.xml")).toContain('w:w="12240"');
  });

  // Regression: the letterhead was in the font of the text, while the PDF and the screen have it in its own (band-font.ts).
  it("puts the letterhead in its own font when it has one, and nothing else", async () => {
    const parts = async (bandFont?: "arial" | null) => {
      const { zip, read } = await unzip(await buildDocx({ title: "ZZ", bodyHtml: "<p>ZZ body</p>", pageSize: "A4", margins: { top: 25, bottom: 25, left: 20, right: 20 }, headerHtml: "<p><strong>ZZ head</strong></p>", footerHtml: "<p>ZZ foot</p>", bandFont }));
      return Promise.all([/header\d*\.xml$/, /footer\d*\.xml$/, /word\/document\.xml$/].map(async (name) => (await read(Object.keys(zip.files).find((one) => name.test(one))!)).match(/w:ascii="[^"]*"/g)));
    };
    expect(await parts("arial")).toEqual([['w:ascii="Arial"'], ['w:ascii="Arial"'], null]);
    expect(await parts(null)).toEqual([null, null, null]);
    expect(await parts()).toEqual([null, null, null]);
  });

  it("makes an empty document openable", async () => {
    const bytes = await buildDocx({ title: "Empty", bodyHtml: "", pageSize: "A4", margins: { top: 25, bottom: 25, left: 20, right: 20 }, headerHtml: "", footerHtml: "" });
    expect(await (await unzip(bytes)).read("word/document.xml")).toContain("<w:body>");
  });
});
