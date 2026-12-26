import JSZip from "jszip";
import { describe, expect, it } from "vitest";
import { checkXmlDepth } from "./check-xml-depth";
import { findDescendants } from "./find-descendants";
import { parseWordXml } from "./parse-word-xml";
import { buildOakDocValues } from "./build-oak-doc-values";
import { escapeXmlText } from "./escape-xml-text";
import { evaluateCondition } from "./evaluate-condition";
import { fillOakDoc } from "./fill-oak-doc";
import { formatPatternDate } from "./format-pattern-date";
import { isoFromText } from "./iso-from-text";
import { openDocxZip } from "./open-docx-zip";
import { readTitleOptions } from "./read-title-options";
import { scanOakDocFile } from "./scan-oak-doc-file";

const NS = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:w15="http://schemas.microsoft.com/office/word/2012/wordml"';
const DECL = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
const field = (tag: string) => '<w:sdt><w:sdtPr><w:alias w:val="Field"/><w:tag w:val="' + tag + '"/><w:id w:val="1"/></w:sdtPr><w:sdtContent><w:r><w:t>{{' + tag + "}}</w:t></w:r></w:sdtContent></w:sdt>";
const para = (inner: string) => "<w:p>" + inner + "</w:p>";
const text = (value: string) => "<w:r><w:t>" + value + "</w:t></w:r>";
const condition = (id: string, inner: string) => '<w:sdt><w:sdtPr><w:tag w:val="oakdoc.condition.' + id + '"/><w:id w:val="5"/></w:sdtPr><w:sdtContent>' + inner + "</w:sdtContent></w:sdt>";
const property = (id: string, definition: Record<string, unknown>) =>
  '<property fmtid="{D5CDD505-2E9C-101B-9397-08002B2CF9AE}" pid="2" name="OakDoc.Condition.' + id + '"><vt:lpwstr>' + JSON.stringify({ schemaVersion: 1, ...definition }).replace(/"/g, "&quot;") + "</vt:lpwstr></property>";
const section = (tag: string, inner: string) =>
  '<w:sdt><w:sdtPr><w:tag w:val="' + tag + '"/><w:id w:val="2"/><w15:repeatingSection/></w:sdtPr><w:sdtContent><w:sdt><w:sdtPr><w:id w:val="3"/><w15:repeatingSectionItem/></w:sdtPr><w:sdtContent>' + inner + "</w:sdtContent></w:sdt></w:sdtContent></w:sdt>";

async function docx(input: { body: string; header?: string; conditions?: string }): Promise<Uint8Array> {
  const zip = new JSZip();
  zip.file("word/document.xml", DECL + "<w:document " + NS + "><w:body>" + input.body + "</w:body></w:document>");
  if (input.header) zip.file("word/header1.xml", DECL + "<w:hdr " + NS + ">" + input.header + "</w:hdr>");
  if (input.conditions) zip.file("docProps/custom.xml", DECL + '<Properties xmlns="http://schemas.openxmlformats.org/officeDocument/2006/custom-properties" xmlns:vt="http://schemas.openxmlformats.org/officeDocument/2006/docPropsVTypes">' + input.conditions + "</Properties>");
  return zip.generateAsync({ type: "uint8array", compression: "DEFLATE" });
}
async function part(bytes: Uint8Array, name: string): Promise<string> {
  return (await JSZip.loadAsync(bytes)).file(name)!.async("string");
}
const empty = { values: {}, dates: {}, items: {} };

describe("zip bombs", () => {
  it("refuses a part that would inflate past 20 MB, though the zip itself is tiny", async () => {
    const zip = new JSZip();
    zip.file("word/document.xml", Buffer.alloc(25 * 1024 * 1024, 97));
    const bytes = await zip.generateAsync({ type: "uint8array", compression: "DEFLATE" });
    expect(bytes.length).toBeLessThan(200 * 1024);
    await expect(openDocxZip(bytes)).rejects.toThrow("too large or too complex");
    await expect(scanOakDocFile(bytes)).rejects.toThrow("too large or too complex");
    await expect(fillOakDoc(bytes, empty)).rejects.toThrow("too large or too complex");
  });

  it("refuses more than 100 MB in all", async () => {
    const zip = new JSZip();
    zip.file("word/document.xml", DECL + "<w:document " + NS + "><w:body/></w:document>");
    for (let index = 0; index < 6; index += 1) zip.file("word/media/image" + index + ".bin", Buffer.alloc(18 * 1024 * 1024, 0));
    await expect(openDocxZip(await zip.generateAsync({ type: "uint8array", compression: "DEFLATE" }))).rejects.toThrow("too large or too complex");
  }, 60_000);

  it("refuses more than 2,000 entries", async () => {
    const zip = new JSZip();
    zip.file("word/document.xml", DECL + "<w:document " + NS + "><w:body/></w:document>");
    for (let index = 0; index < 2100; index += 1) zip.file("word/media/p" + index + ".txt", "x");
    await expect(openDocxZip(await zip.generateAsync({ type: "uint8array" }))).rejects.toThrow("too large or too complex");
  });

  it("opens an ordinary file", async () => {
    expect(Object.keys((await openDocxZip(await docx({ body: para(field("company.name")) }))).files)).toContain("word/document.xml");
  });
});

describe("conditions on empty company details", () => {
  it("is false, not unknown, when a company has no second activity", async () => {
    const conditions = property("s", { field: "company.secondaryActivity", operator: "truthy" });
    const body = condition("s", para(text("Second activity: ") + field("company.secondaryActivity"))) + para(text("Kept"));
    const values = buildOakDocValues({ data: { company: { name: "A" } }, master: {}, askedTags: [], generatedBy: null, directorCount: 0, shareholderCount: 0, extra: { "company.secondaryActivity": "" } });
    const result = await fillOakDoc(await docx({ body, conditions }), { ...empty, values });
    const xml = await part(result.bytes, "word/document.xml");
    expect(xml).not.toContain("Second activity");
    expect(xml).toContain("Kept");
  });
});

describe("valid Word after filling", () => {
  const conditions = property("c", { field: "company.secondaryActivity", operator: "truthy" });
  const values = { "company.secondaryActivity": "" };

  it("gives a table cell emptied by a removed condition block its paragraph", async () => {
    const cell = "<w:tbl><w:tr><w:tc>" + condition("c", para(text("Gone"))) + "</w:tc><w:tc>" + para(text("Stays")) + "</w:tc></w:tr></w:tbl>";
    const xml = await part((await fillOakDoc(await docx({ body: cell, conditions }), { ...empty, values })).bytes, "word/document.xml");
    expect(xml).not.toContain("Gone");
    expect(xml).toContain("<w:tc><w:p/></w:tc>");
  });

  it("removes a table that has no rows left", async () => {
    const table = "<w:tbl><w:tblPr/>" + condition("c", "<w:tr><w:tc>" + para(text("Row")) + "</w:tc></w:tr>") + "</w:tbl>" + para(text("After"));
    const xml = await part((await fillOakDoc(await docx({ body: table, conditions }), { ...empty, values })).bytes, "word/document.xml");
    expect(xml).not.toContain("<w:tbl");
    expect(xml).toContain("After");
  });
});

describe("conditions and sections in headers and footers", () => {
  it("resolves them there as in the body", async () => {
    const conditions = property("h", { field: "company.secondaryActivity", operator: "truthy" });
    const header = condition("h", para(text("Header condition"))) + section("repeat.directors", para(field("director.name")));
    const result = await fillOakDoc(await docx({ body: para(text("Body")), header, conditions }), {
      ...empty,
      values: { "company.secondaryActivity": "" },
      items: { "repeat.directors": [{ values: { "director.name": "Alex Tan" }, dates: {} }, { values: { "director.name": "Mei Tan" }, dates: {} }] },
    });
    const xml = await part(result.bytes, "word/header1.xml");
    expect(xml).not.toContain("Header condition");
    expect(xml).toContain("Alex Tan");
    expect(xml).toContain("Mei Tan");
    expect(xml).not.toContain("repeatingSection");
  });
});

describe("dates typed day first", () => {
  it("reads ISO, day/month/year and day month-name year", () => {
    expect(isoFromText("2026-12-01")).toBe("2026-12-01");
    expect(isoFromText("1/12/2026")).toBe("2026-12-01");
    expect(isoFromText("01-12-2026")).toBe("2026-12-01");
    expect(isoFromText("1 Dec 2026")).toBe("2026-12-01");
    expect(isoFromText("1 December 2026")).toBe("2026-12-01");
  });
  it("never reads month first, and refuses what is not a real date", () => {
    expect(isoFromText("12/25/2026")).toBeNull();
    expect(isoFromText("31 Feb 2026")).toBeNull();
    expect(isoFromText("Dec 1, 2026")).toBeNull();
    expect(isoFromText("soon")).toBeNull();
    expect(isoFromText(undefined)).toBeNull();
  });
});

describe("weekday date patterns", () => {
  it("prints the weekday for dddd and ddd", () => {
    expect(formatPatternDate("2026-12-01", "dddd, MMMM d, yyyy")).toBe("Tuesday, December 1, 2026");
    expect(formatPatternDate("2026-12-06", "ddd d MMM")).toBe("Sun 6 Dec");
  });
  it("falls back to the default pattern when the pattern has nothing to print", () => {
    expect(formatPatternDate("2026-12-01", "free text")).toBe("1 Dec 2026");
    expect(formatPatternDate("2026-02-30")).toBeUndefined();
  });
  it("reads a day and a year in capitals, as Word does, and a year alone in a field title", () => {
    expect(formatPatternDate("2026-12-03", "DD MMMM YYYY")).toBe("03 December 2026");
    expect(formatPatternDate("2026-12-03", "YYYY")).toBe("2026");
    expect(readTitleOptions("Resolution year · yyyy").dateFormat).toBe("yyyy");
    expect(readTitleOptions("Resolution year · YYYY").dateFormat).toBe("yyyy");
  });
  it("reads a weekday pattern from a field title", () => {
    expect(readTitleOptions("Today · dddd, MMMM d, yyyy").dateFormat).toBe("dddd, MMMM d, yyyy");
  });
  it("prints it in the document", async () => {
    const body = para(field("system.currentDate").replace("Field", "Today · dddd, MMMM d, yyyy"));
    const result = await fillOakDoc(await docx({ body }), { values: { "system.currentDate": "1 Dec 2026" }, dates: { "system.currentDate": "2026-12-01" }, items: {} });
    expect(await part(result.bytes, "word/document.xml")).toContain("Tuesday, December 1, 2026");
  });
});

describe("own-property lookups", () => {
  it("does not read inherited names as values", () => {
    expect(evaluateCondition({ field: "toString", operator: "truthy" }, {})).toBe(false);
    expect(evaluateCondition({ field: "constructor", operator: "equals", value: "" }, {})).toBe(true);
  });
  it("leaves a section named like an inherited property alone", async () => {
    const result = await fillOakDoc(await docx({ body: section("constructor", para(text("Kept"))) }), empty);
    expect(await part(result.bytes, "word/document.xml")).toContain("Kept");
  });
});

describe("characters XML forbids", () => {
  it("drops the control characters and U+FFFE and U+FFFF", () => {
    expect(escapeXmlText("a" + String.fromCharCode(0xfffe, 0xffff, 1) + "b&")).toBe("ab&amp;");
  });
});

describe("deeply nested XML", () => {
  const nested = (depth: number) => "<w:r>".repeat(depth) + "<w:t>x</w:t>" + "</w:r>".repeat(depth);

  it("refuses a part nested more than 1,000 deep, in plain words, before parsing it", async () => {
    const bytes = await docx({ body: nested(1200) });
    await expect(scanOakDocFile(bytes)).rejects.toThrow("This Word file is too complex to read.");
    await expect(fillOakDoc(bytes, empty)).rejects.toThrow("too complex");
  });

  it("reads a deep but reasonable part, and finds controls in it without overflowing", async () => {
    const bytes = await docx({ body: "<w:p>" + nested(900) + field("company.name") + "</w:p>" });
    expect((await scanOakDocFile(bytes)).controlTags).toEqual(["company.name"]);
    const result = await fillOakDoc(bytes, { ...empty, values: { "company.name": "Kopi Lane" } });
    expect(await part(result.bytes, "word/document.xml")).toContain("Kopi Lane");
  });

  it("counts self-closing tags and siblings as no depth", () => {
    expect(() => checkXmlDepth("<a>" + "<b/>".repeat(5000) + "</a>")).not.toThrow();
    expect(() => checkXmlDepth("<a>".repeat(1001))).toThrow("too complex");
  });

  it("finds descendants in document order with the iterative walk", async () => {
    const bytes = await docx({ body: para(field("a.one")) + para(field("a.two") + field("a.three")) });
    expect((await scanOakDocFile(bytes)).controlTags).toEqual(["a.one", "a.three", "a.two"]);
    const { doc } = parseWordXml("<r><x id='1'><x id='2'/></x><x id='3'/></r>");
    expect(findDescendants(doc, "x").map((element) => element.attribs.id)).toEqual(["1", "2", "3"]);
  });
});
