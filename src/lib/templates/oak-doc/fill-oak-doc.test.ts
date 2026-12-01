import JSZip from "jszip";
import { describe, expect, it } from "vitest";
import { fillOakDoc } from "./fill-oak-doc";
import { scanOakDocFile } from "./scan-oak-doc-file";

const NS = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:w14="http://schemas.microsoft.com/office/word/2010/wordml" xmlns:w15="http://schemas.microsoft.com/office/word/2012/wordml"';
const DECLARATION = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';

let counter = 1000;

// An inline field control with placeholder text, as Oakcloud writes it.
function field(tag: string, title = "Field"): string {
  counter += 1;
  return '<w:sdt><w:sdtPr><w:alias w:val="' + title + '"/><w:tag w:val="' + tag + '"/><w:id w:val="' + counter + '"/></w:sdtPr><w:sdtContent><w:r><w:rPr><w:b/></w:rPr><w:t>{{' + tag + '}}</w:t></w:r></w:sdtContent></w:sdt>';
}

// A field control Word still shows as placeholder text: a field that was deleted in the editor.
function deletedField(tag: string): string {
  return field(tag).replace("</w:sdtPr>", "<w:showingPlcHdr/></w:sdtPr>");
}

function para(inner: string): string {
  counter += 1;
  return '<w:p w14:paraId="' + counter.toString(16).toUpperCase().padStart(8, "0") + '">' + inner + "</w:p>";
}

function text(value: string): string {
  return '<w:r><w:t xml:space="preserve">' + value + "</w:t></w:r>";
}

// A condition block around some paragraphs.
function condition(id: string, inner: string): string {
  counter += 1;
  return '<w:sdt><w:sdtPr><w:tag w:val="oakdoc.condition.' + id + '"/><w:id w:val="' + counter + '"/></w:sdtPr><w:sdtContent>' + inner + "</w:sdtContent></w:sdt>";
}

// A repeating section holding one item (the template copy).
function repeater(tag: string, inner: string): string {
  counter += 1;
  const outer = counter;
  counter += 1;
  return '<w:sdt><w:sdtPr><w:alias w:val="Directors"/><w:tag w:val="' + tag + '"/><w:id w:val="' + outer + '"/><w15:repeatingSection/></w:sdtPr><w:sdtContent><w:sdt><w:sdtPr><w:id w:val="' + counter + '"/><w15:repeatingSectionItem/></w:sdtPr><w:sdtContent>' + inner + "</w:sdtContent></w:sdt></w:sdtContent></w:sdt>";
}

function conditionProperty(id: string, definition: Record<string, unknown>): string {
  const json = JSON.stringify({ schemaVersion: 1, ...definition }).replace(/"/g, "&quot;");
  return '<property fmtid="{D5CDD505-2E9C-101B-9397-08002B2CF9AE}" pid="2" name="OakDoc.Condition.' + id + '"><vt:lpwstr>' + json + "</vt:lpwstr></property>";
}

// A small Word file: a document body, optionally a header and the custom properties that define conditions.
export async function buildDocx(input: { body: string; header?: string; conditions?: string }): Promise<Uint8Array> {
  const zip = new JSZip();
  zip.file("[Content_Types].xml", DECLARATION + '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"/>');
  zip.file("word/document.xml", DECLARATION + "<w:document " + NS + "><w:body>" + input.body + "</w:body></w:document>");
  if (input.header) zip.file("word/header1.xml", DECLARATION + "<w:hdr " + NS + ">" + input.header + "</w:hdr>");
  if (input.conditions) {
    zip.file("docProps/custom.xml", DECLARATION + '<Properties xmlns="http://schemas.openxmlformats.org/officeDocument/2006/custom-properties" xmlns:vt="http://schemas.openxmlformats.org/officeDocument/2006/docPropsVTypes">' + input.conditions + "</Properties>");
  }
  return zip.generateAsync({ type: "uint8array" });
}

export async function readPart(bytes: Uint8Array, name: string): Promise<string> {
  const zip = await JSZip.loadAsync(bytes);
  return zip.file(name)!.async("string");
}

const empty = { values: {}, dates: {}, items: {} };
const empty_ = () => ({ dates: {}, items: {} });

describe("fillOakDoc fields", () => {
  it("writes a value into the control and keeps its run formatting", async () => {
    const bytes = await buildDocx({ body: para(text("Company: ") + field("company.name")) });
    const result = await fillOakDoc(bytes, { ...empty, values: { "company.name": "Kopi Lane Holdings Pte Ltd" } });
    const xml = await readPart(result.bytes, "word/document.xml");
    expect(xml).toContain("<w:rPr><w:b/></w:rPr><w:t>Kopi Lane Holdings Pte Ltd</w:t>");
    expect(xml).not.toContain("{{company.name}}");
    expect(xml.startsWith('<?xml version="1.0" encoding="UTF-8" standalone="yes"?>')).toBe(true);
    expect(result.unresolvedTags).toEqual([]);
  });

  it("escapes markup in values and keeps non-ASCII text", async () => {
    const bytes = await buildDocx({ body: para(field("company.name")) });
    const result = await fillOakDoc(bytes, { ...empty, values: { "company.name": 'Tom & Jerry <Café> "日本"' } });
    const xml = await readPart(result.bytes, "word/document.xml");
    expect(xml).toContain("Tom &amp; Jerry &lt;Café&gt; \"日本\"");
  });

  it("turns line breaks into Word line breaks and keeps edge spaces", async () => {
    const bytes = await buildDocx({ body: para(field("company.registeredAddress")) });
    const result = await fillOakDoc(bytes, { ...empty, values: { "company.registeredAddress": " 1 Example Road\nSingapore 000000" } });
    const xml = await readPart(result.bytes, "word/document.xml");
    expect(xml).toContain('<w:t xml:space="preserve"> 1 Example Road</w:t><w:br/><w:t>Singapore 000000</w:t>');
  });

  it("prints in the case or date pattern the field title asks for", async () => {
    const body = para(field("company.name", "Company name · UPPERCASE") + field("company.incorporationDate", "Incorporation date · dd/MM/yyyy") + field("system.currentDate", "Today · do MMMM yyyy") + field("company.uen", "UEN"));
    const result = await fillOakDoc(await buildDocx({ body }), {
      values: { "company.name": "Kopi Lane", "company.incorporationDate": "1 Dec 2026", "system.currentDate": "3 Dec 2026", "company.uen": "202600001K" },
      dates: { "company.incorporationDate": "2026-12-01", "system.currentDate": "2026-12-03" },
      items: {},
    });
    const xml = await readPart(result.bytes, "word/document.xml");
    expect(xml).toContain("KOPI LANE");
    expect(xml).toContain("01/12/2026");
    expect(xml).toContain("3rd December 2026");
    expect(xml).toContain("202600001K");
  });

  it("fills headers and footers too", async () => {
    const bytes = await buildDocx({ body: para(text("Body")), header: para(field("company.name")) });
    const result = await fillOakDoc(bytes, { ...empty, values: { "company.name": "Kopi Lane" } });
    expect(await readPart(result.bytes, "word/header1.xml")).toContain("<w:t>Kopi Lane</w:t>");
  });

  it("leaves a control with no value as it was and lists its tag; a blank value is listed too", async () => {
    const bytes = await buildDocx({ body: para(field("selectedDirector.name") + field("custom.venue") + field("directors.isPlural")) });
    const result = await fillOakDoc(bytes, { ...empty, values: { "custom.venue": "", "directors.isPlural": "" } });
    const xml = await readPart(result.bytes, "word/document.xml");
    expect(xml).toContain("{{selectedDirector.name}}");
    expect(result.unresolvedTags).toEqual(["custom.venue", "selectedDirector.name"]);
  });

  it("does not touch signature markers or other oakdoc controls", async () => {
    const marker = '<w:sdt><w:sdtPr><w:tag w:val="oakdoc.signature.v1.provider"/></w:sdtPr><w:sdtContent><w:r><w:t>Sign here</w:t></w:r></w:sdtContent></w:sdt>';
    const result = await fillOakDoc(await buildDocx({ body: para(marker) }), empty);
    expect(await readPart(result.bytes, "word/document.xml")).toContain("Sign here");
    expect(result.unresolvedTags).toEqual([]);
  });

  it("keeps every other part of the file", async () => {
    const result = await fillOakDoc(await buildDocx({ body: para(field("company.name")) }), { ...empty, values: { "company.name": "A" } });
    const zip = await JSZip.loadAsync(result.bytes);
    expect(Object.keys(zip.files)).toContain("[Content_Types].xml");
  });
});

describe("fillOakDoc deleted fields and edge text", () => {
  it("clears a field the editor still shows as placeholder text, and an empty one, instead of filling it", async () => {
    const empty = '<w:sdt><w:sdtPr><w:tag w:val="company.uen"/><w:id w:val="7"/></w:sdtPr><w:sdtContent><w:r><w:t></w:t></w:r></w:sdtContent></w:sdt>';
    const prompt = '<w:sdt><w:sdtPr><w:tag w:val="company.uen"/><w:id w:val="8"/></w:sdtPr><w:sdtContent><w:r><w:t>Click here to enter text.</w:t></w:r></w:sdtContent></w:sdt>';
    const body = para(text("A ") + deletedField("company.name") + text(" B")) + para(empty + prompt) + para(field("company.name"));
    const result = await fillOakDoc(await buildDocx({ body }), { ...empty_(), values: { "company.name": "Kopi Lane", "company.uen": "202600001K" } });
    const xml = await readPart(result.bytes, "word/document.xml");
    expect(xml.match(/Kopi Lane/g)?.length).toBe(1);
    expect(xml).not.toContain("202600001K");
    expect(xml).not.toContain("Click here");
    expect(xml.match(/<w:sdt>/g)?.length).toBe(1);
  });

  it("keeps a table cell's paragraph when a deleted field was all it held", async () => {
    const cell = "<w:tbl><w:tr><w:tc>" + deletedField("company.name") + "</w:tc></w:tr></w:tbl>";
    const result = await fillOakDoc(await buildDocx({ body: cell }), { ...empty_(), values: { "company.name": "Kopi Lane" } });
    expect(await readPart(result.bytes, "word/document.xml")).toContain("<w:tc>");
    expect(await readPart(result.bytes, "word/document.xml")).toMatch(/<w:tc>[^]*<w:p/);
  });

  it("moves text typed inside a field beside its token out of the field, so filling does not overwrite it", async () => {
    const typed = field("company.name").replace("{{company.name}}", "Dear {{company.name}}, hello");
    const result = await fillOakDoc(await buildDocx({ body: para(typed) }), { ...empty_(), values: { "company.name": "Kopi Lane" } });
    const xml = await readPart(result.bytes, "word/document.xml");
    expect(xml).toContain("Dear ");
    expect(xml).toContain(", hello");
    expect(xml.indexOf("Dear ")).toBeLessThan(xml.indexOf("Kopi Lane"));
    expect(xml.indexOf("Kopi Lane")).toBeLessThan(xml.indexOf(", hello"));
  });
});

describe("fillOakDoc conditions", () => {
  const conditions = conditionProperty("a1", { field: "directors.isPlural", operator: "truthy" })
    + conditionProperty("b2", { field: "company.entityType", operator: "equals", value: "Private company limited by shares" })
    + conditionProperty("c3", { field: "selectedDirector.name", operator: "truthy" });

  it("keeps the content of a condition that holds and removes one that does not", async () => {
    const body = condition("a1", para(text("Directors"))) + condition("b2", para(text("Private company"))) + condition("b2", para(text("Also kept")));
    const result = await fillOakDoc(await buildDocx({ body, conditions }), {
      ...empty,
      values: { "directors.isPlural": "", "company.entityType": "Private company limited by shares" },
    });
    const xml = await readPart(result.bytes, "word/document.xml");
    expect(xml).not.toContain("Directors");
    expect(xml).toContain("Private company");
    expect(xml).toContain("Also kept");
    expect(xml).not.toContain("oakdoc.condition");
  });

  it("refuses, in plain words, a condition on a field it has no data for", async () => {
    const body = condition("c3", para(text("Hello")));
    await expect(fillOakDoc(await buildDocx({ body, conditions }), empty)).rejects.toThrow(/conditions on fields Oakportal has no data for yet: selectedDirector.name/);
  });

  it("treats an amount of nothing as no value", async () => {
    const zero = conditionProperty("z", { field: "company.paidUpCapital", operator: "truthy" });
    const body = condition("z", para(text("Has capital")));
    const result = await fillOakDoc(await buildDocx({ body, conditions: zero }), { ...empty, values: { "company.paidUpCapital": "S$0.00" } });
    expect(await readPart(result.bytes, "word/document.xml")).not.toContain("Has capital");
  });
});

describe("fillOakDoc repeating sections", () => {
  const item = (name: string, role: string, extra: Record<string, string> = {}) => ({ values: { "director.name": name, "director.role": role, ...extra }, dates: {} });
  const body = para(text("Before")) + repeater("repeat.directors", para(field("director.name") + text(" – ") + field("director.role"))) + para(text("After"));

  it("repeats the section once per item, in order, with fresh ids", async () => {
    const result = await fillOakDoc(await buildDocx({ body }), { ...empty, items: { "repeat.directors": [item("Alex Tan", "Director"), item("Mary Lee", "Managing director")] } });
    const xml = await readPart(result.bytes, "word/document.xml");
    expect(xml.indexOf("Before")).toBeLessThan(xml.indexOf("Alex Tan"));
    expect(xml.indexOf("Alex Tan")).toBeLessThan(xml.indexOf("Mary Lee"));
    expect(xml.indexOf("Mary Lee")).toBeLessThan(xml.indexOf("After"));
    expect(xml).toContain("Managing director");
    expect(xml).not.toContain("repeatingSection");
    expect(xml).not.toContain("{{director.name}}");
    const paraIds = [...xml.matchAll(/w14:paraId="([0-9A-F]+)"/g)].map((match) => match[1]);
    expect(new Set(paraIds).size).toBe(paraIds.length);
    expect(result.unresolvedTags).toEqual([]);
  });

  it("removes the section when nobody is listed", async () => {
    const result = await fillOakDoc(await buildDocx({ body }), { ...empty, items: { "repeat.directors": [] } });
    const xml = await readPart(result.bytes, "word/document.xml");
    expect(xml).not.toContain("director");
    expect(xml).toContain("After");
  });

  it("resolves a condition on an item's own field for each person", async () => {
    const conditions = conditionProperty("k", { field: "director.nationality", operator: "truthy" });
    const inner = para(field("director.name")) + condition("k", para(text("Nationality: ") + field("director.nationality")));
    const result = await fillOakDoc(await buildDocx({ body: repeater("repeat.directors", inner), conditions }), {
      ...empty,
      items: { "repeat.directors": [item("Alex Tan", "Director", { "director.nationality": "Singaporean" }), item("Mary Lee", "Director", { "director.nationality": "" })] },
    });
    const xml = await readPart(result.bytes, "word/document.xml");
    expect(xml.match(/Nationality: /g)?.length).toBe(1);
    expect(xml).toContain("Singaporean");
  });

  it("prints an item field with no source blank and reports it as left blank", async () => {
    const inner = para(field("shareholder.name") + field("shareholder.address"));
    const result = await fillOakDoc(await buildDocx({ body: repeater("repeat.shareholders", inner) }), {
      ...empty,
      items: { "repeat.shareholders": [{ values: { "shareholder.name": "Mary Lee" }, dates: {} }] },
    });
    // Oakportal holds no record of it: it prints blank, is reported as left blank, and does not count as missing.
    expect(result.unresolvedTags).toEqual([]);
    expect(result.blankedTags).toEqual(["shareholder.address"]);
    expect(await readPart(result.bytes, "word/document.xml")).not.toContain("{{shareholder.address}}");
  });

  it("prints an item's date in the pattern its field asks for", async () => {
    const inner = para(field("director.appointmentDate", "Appointed · dd/MM/yyyy"));
    const result = await fillOakDoc(await buildDocx({ body: repeater("repeat.directors", inner) }), {
      ...empty,
      items: { "repeat.directors": [{ values: { "director.appointmentDate": "1 Dec 2026" }, dates: { "director.appointmentDate": "2026-12-01" } }] },
    });
    expect(await readPart(result.bytes, "word/document.xml")).toContain("01/12/2026");
  });

  it("refuses a condition inside a section on an item field it has no data for, instead of dropping the block", async () => {
    const conditions = conditionProperty("c", { field: "shareholder.isCorporate", operator: "truthy" });
    const inner = para(field("shareholder.name")) + condition("c", para(text("Company details")));
    const body = repeater("repeat.shareholders", inner);
    await expect(fillOakDoc(await buildDocx({ body, conditions }), { ...empty, items: { "repeat.shareholders": [{ values: { "shareholder.name": "Mary Lee" }, dates: {} }] } })).rejects.toThrow(
      /conditions on fields Oakportal has no data for yet: shareholder.isCorporate/,
    );
  });

  it("decides a condition on the stored value when one is given", async () => {
    const conditions = conditionProperty("e", { field: "company.entityType", operator: "equals", value: "PRIVATE_LIMITED" });
    const result = await fillOakDoc(await buildDocx({ body: condition("e", para(text("Private limited"))), conditions }), {
      ...empty,
      values: { "company.entityType": "Private limited" },
      conditionValues: { "company.entityType": "PRIVATE_LIMITED" },
    });
    expect(await readPart(result.bytes, "word/document.xml")).toContain("Private limited");
  });

  it("removes a condition on an item field that sits outside every section", async () => {
    const conditions = conditionProperty("o", { field: "director.name", operator: "truthy" });
    const result = await fillOakDoc(await buildDocx({ body: condition("o", para(text("Stray"))) + para(text("Kept")), conditions }), empty);
    const xml = await readPart(result.bytes, "word/document.xml");
    expect(xml).not.toContain("Stray");
    expect(xml).toContain("Kept");
  });
});

describe("scanOakDocFile field list", () => {
  it("lists field, section and signature controls and the fields conditions test, but not condition blocks or partials", async () => {
    const marker = '<w:sdt><w:sdtPr><w:tag w:val="oakdoc.signature.v1.provider"/></w:sdtPr><w:sdtContent><w:r><w:t>Sign</w:t></w:r></w:sdtContent></w:sdt>';
    const partial = '<w:sdt><w:sdtPr><w:tag w:val="oakdoc.partial:abc"/></w:sdtPr><w:sdtContent><w:r><w:t>Partial</w:t></w:r></w:sdtContent></w:sdt>';
    const body = para(field("company.name") + marker + partial) + condition("a", para(text("x"))) + repeater("repeat.directors", para(field("director.name")));
    const bytes = await buildDocx({ body, conditions: conditionProperty("a", { field: "custom.flag", operator: "truthy" }) });
    expect((await scanOakDocFile(bytes)).fieldTags).toEqual(["company.name", "custom.flag", "director.name", "oakdoc.signature.v1.provider", "repeat.directors"]);
  });
});

describe("scanOakDocFile", () => {
  it("lists the control tags of the document and headers, each once", async () => {
    const bytes = await buildDocx({ body: para(field("company.name") + field("company.name")), header: para(field("company.uen")) });
    expect((await scanOakDocFile(bytes)).controlTags).toEqual(["company.name", "company.uen"]);
  });

  it("rejects bytes that are not a Word file", async () => {
    await expect(scanOakDocFile(new TextEncoder().encode("not a zip"))).rejects.toThrow("not a Word document");
    const zip = new JSZip();
    zip.file("other.txt", "x");
    await expect(scanOakDocFile(await zip.generateAsync({ type: "uint8array" }))).rejects.toThrow("Not a Word file.");
  });
});
