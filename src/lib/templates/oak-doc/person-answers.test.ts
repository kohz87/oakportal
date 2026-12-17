import JSZip from "jszip";
import { describe, expect, it } from "vitest";
import { applyPersonAnswers } from "./apply-person-answers";
import { fillOakDoc } from "./fill-oak-doc";
import { fillPersonAnswers } from "./fill-person-answers";
import { formatPersonAnswer } from "./format-person-answer";
import type { OakDocItem } from "./oak-doc-types";
import type { OakDocPersonField } from "./person-field-types";
import { personFieldsBySection } from "./person-fields-by-section";
import { personKeys } from "./person-keys";
import { personSectionLabel } from "./person-section-label";
import { readPersonFieldDefinitions } from "./read-person-field-definitions";
import { resolvePersonAnswers } from "./resolve-person-answers";
import { scanOakDocFile } from "./scan-oak-doc-file";

const NS = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:w14="http://schemas.microsoft.com/office/word/2010/wordml" xmlns:w15="http://schemas.microsoft.com/office/word/2012/wordml"';
let counter = 4000;
const field = (tag: string) => {
  counter += 1;
  return '<w:sdt><w:sdtPr><w:alias w:val="Field"/><w:tag w:val="' + tag + '"/><w:id w:val="' + counter + '"/></w:sdtPr><w:sdtContent><w:r><w:t>{{' + tag + "}}</w:t></w:r></w:sdtContent></w:sdt>";
};
const section = (tag: string, inner: string) => {
  counter += 2;
  return '<w:sdt><w:sdtPr><w:tag w:val="' + tag + '"/><w:id w:val="' + counter + '"/><w15:repeatingSection/></w:sdtPr><w:sdtContent><w:sdt><w:sdtPr><w:id w:val="' + (counter + 1) + '"/><w15:repeatingSectionItem/></w:sdtPr><w:sdtContent>' + inner + "</w:sdtContent></w:sdt></w:sdtContent></w:sdt>";
};
async function docx(body: string): Promise<Uint8Array> {
  const zip = new JSZip();
  zip.file("word/document.xml", '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document ' + NS + "><w:body>" + body + "</w:body></w:document>");
  return zip.generateAsync({ type: "uint8array" });
}
const text = async (bytes: Uint8Array) => (await (await JSZip.loadAsync(bytes)).file("word/document.xml")!.async("string")).replace(/<[^>]+>/g, "|").replace(/\|+/g, "|");

const shares: OakDocPersonField = { key: "shares", label: "Shares transferred", type: "number", required: true, totalOf: "total_shares" };
const person = (name: string): OakDocItem => ({ person: name, values: { "contact.name": name }, dates: {} });

describe("the questions a template asks about each person", () => {
  it("finds each item field and the section it sits in, and ignores one outside any section", async () => {
    const scan = await scanOakDocFile(await docx(section("repeat.contacts.transferor", field("item.shares") + field("item.certificate_no")) + section("repeat.directors", field("item.shares")) + field("item.loose")));
    expect(scan.personFields).toEqual([
      { section: "repeat.contacts.transferor", key: "shares" },
      { section: "repeat.contacts.transferor", key: "certificate_no" },
      { section: "repeat.directors", key: "shares" },
    ]);
    expect(scan.unsupportedTags).toEqual([]);
  });

  it("names and types each question from the template's own definitions, and from its key when it has none", () => {
    const definitions = readPersonFieldDefinitions([
      { key: "item.shares", fieldKind: "personField", repeaterTag: "repeat.contacts.transferor", label: "Shares transferred", type: "number", required: true, totalOf: "total_shares" },
      { key: "item.bad key", fieldKind: "personField", repeaterTag: "repeat.directors" },
      { key: "custom.venue" },
      "not an entry",
    ]);
    const fields = personFieldsBySection(
      [{ section: "repeat.contacts.transferor", key: "shares" }, { section: "repeat.contacts.transferor", key: "certificate_no" }, { section: "repeat.contacts.transferor", key: "shares" }],
      definitions,
    );
    expect(fields["repeat.contacts.transferor"]).toEqual([
      shares,
      { key: "certificate_no", label: "Certificate no", type: "text", required: false, totalOf: null },
    ]);
  });

  it("says the section in plain words", () => {
    expect(personSectionLabel("repeat.directors")).toBe("Directors");
    expect(personSectionLabel("repeat.contacts.corporate-secretary-to-be-appointed")).toBe("Corporate secretary to be appointed");
    expect(personSectionLabel("repeat.authorisedRepresentatives")).toBe("Authorised representatives");
  });

  it("keys people by name, and tells two people of the same name apart", () => {
    expect(personKeys(["Mei Ling Tan", "mei ling tan ", "Ravi Menon"])).toEqual(["mei ling tan", "mei ling tan#2", "ravi menon"]);
  });
});

describe("what is typed for each person", () => {
  it("reads only a whole amount, and refuses anything that merely contains numbers", () => {
    expect(formatPersonAnswer("S$1,000.50", "currency").text).toBe("S$1,000.50");
    expect(formatPersonAnswer("1 000", "number").text).toBe("1,000");
    expect(formatPersonAnswer("SGD 0.05", "currency").text).toBe("S$0.05");
    for (const bad of ["2 x 500", "12/3", "5 million", "1e6", "-5", "1.2.3", "1,00", "S$"]) {
      expect(formatPersonAnswer(bad, "number").text).toBe(bad);
      expect(resolvePersonAnswers({ fields: { s: [{ key: "k", label: "Shares", type: "number", required: false, totalOf: null }] }, people: { s: [{ key: "a", name: "A" }] }, answers: { s: { a: { k: bad } } }, shared: {} }).issues).toHaveLength(1);
    }
  });

  it("prints numbers grouped, amounts as money and dates in one format", () => {
    expect(formatPersonAnswer("12500", "number")).toEqual({ text: "12,500" });
    expect(formatPersonAnswer("1234", "currency")).toEqual({ text: "S$1,234.00" });
    expect(formatPersonAnswer("1/12/2026", "date")).toEqual({ text: "1 Dec 2026", iso: "2026-12-01" });
    expect(formatPersonAnswer("  C-001 ", "text")).toEqual({ text: "C-001" });
    expect(formatPersonAnswer("many", "number")).toEqual({ text: "many" });
    expect(formatPersonAnswer("", "currency")).toEqual({ text: "" });
  });

  const people = { "repeat.contacts.transferor": [{ key: "a", name: "Mei Ling Tan" }, { key: "b", name: "Ravi Menon" }] };
  const fields = { "repeat.contacts.transferor": [shares] };

  it("asks for a required answer, a real number, and numbers that add up to the shared total", () => {
    const base = { fields, people, shared: { "custom.total_shares": "100" } };
    expect(resolvePersonAnswers({ ...base, answers: {} }).issues.map((issue) => issue.message)).toEqual([
      "Missing for Mei Ling Tan (Transferor): Shares transferred.",
      "Missing for Ravi Menon (Transferor): Shares transferred.",
    ]);
    expect(resolvePersonAnswers({ ...base, answers: { "repeat.contacts.transferor": { a: { shares: "lots" }, b: { shares: "40" } } } }).issues.map((issue) => issue.message)).toEqual([
      "Shares transferred for Mei Ling Tan (Transferor) must be a number.",
    ]);
    const short = resolvePersonAnswers({ ...base, answers: { "repeat.contacts.transferor": { a: { shares: "30" }, b: { shares: "40" } } } });
    expect(short.issues.map((issue) => issue.message)).toEqual(["Shares transferred for Transferor adds up to 70, but total shares is 100."]);
    const good = resolvePersonAnswers({ ...base, answers: { "repeat.contacts.transferor": { a: { shares: "60" }, b: { shares: "40" } } } });
    expect(good.issues).toEqual([]);
    expect(good.answers["repeat.contacts.transferor"]).toEqual({ a: { shares: "60" }, b: { shares: "40" } });
  });

  it("names a missing answer by its label as written, even one ending in \"for\" with S$ in it", () => {
    const [issue] = resolvePersonAnswers({
      fields: { "repeat.directors": [{ key: "amount", label: "Amount in S$ applied for", type: "currency", required: true, totalOf: null }] },
      people: { "repeat.directors": [{ key: "a", name: "Hui Min Goh" }] },
      answers: undefined,
      shared: {},
    }).issues;
    expect(issue?.message).toBe("Missing for Hui Min Goh (Directors): Amount in S$ applied for.");
    expect(issue?.message).not.toContain("for for");
    expect(issue?.message).not.toContain("s$");
  });

  it("lets a single person's blank answer take the shared total, and skips a section with nobody in it", () => {
    const one = resolvePersonAnswers({ fields, people: { "repeat.contacts.transferor": [{ key: "a", name: "Mei Ling Tan" }] }, answers: undefined, shared: { "custom.total_shares": "100" } });
    expect(one.issues).toEqual([]);
    expect(one.answers["repeat.contacts.transferor"]).toEqual({ a: { shares: "100" } });
    expect(resolvePersonAnswers({ fields, people: {}, answers: undefined, shared: {} })).toEqual({ answers: {}, issues: [] });
  });

  it("puts each person's printed answers on their item, blank when unanswered", () => {
    const items = { "repeat.contacts.transferor": [person("Mei Ling Tan"), person("Ravi Menon")], "repeat.directors": [person("Other")] };
    const out = applyPersonAnswers(items, { "repeat.contacts.transferor": [shares, { key: "certificate_no", label: "Certificate no", type: "text", required: false, totalOf: null }] }, { "repeat.contacts.transferor": { "mei ling tan": { shares: "1500" } } });
    expect(out["repeat.contacts.transferor"]?.[0]?.values).toMatchObject({ "item.shares": "1,500", "item.certificate_no": "" });
    expect(out["repeat.contacts.transferor"]?.[1]?.values).toMatchObject({ "item.shares": "", "item.certificate_no": "" });
    expect(out["repeat.directors"]).toBe(items["repeat.directors"]);
  });

  it("matches a person by the key their name gives them in the list", () => {
    const result = fillPersonAnswers({
      items: { "repeat.contacts.transferor": [person("Mei Ling Tan"), person("Mei Ling Tan")] },
      fields: { "repeat.contacts.transferor": [{ ...shares, totalOf: null, required: false }] },
      answers: { "repeat.contacts.transferor": { "mei ling tan": { shares: "10" }, "mei ling tan#2": { shares: "20" } } },
      shared: {},
    });
    expect(result.items["repeat.contacts.transferor"]?.map((item) => item.values["item.shares"])).toEqual(["10", "20"]);
  });
});

describe("who is listed in a section", () => {
  const fields = { "repeat.contacts.transferor": [{ ...shares, totalOf: null }] };
  const items = { "repeat.contacts.transferor": [person("Mei Ling Tan"), person("Ravi Menon"), person("Mei Ling Tan")] };

  it("lists everyone when no one is ticked, and only the ticked people when some are", () => {
    const all = fillPersonAnswers({ items, fields, answers: { "repeat.contacts.transferor": { "mei ling tan": { shares: "1" }, "ravi menon": { shares: "2" }, "mei ling tan#2": { shares: "3" } } }, shared: {} });
    expect(all.items["repeat.contacts.transferor"]?.map((item) => item.values["item.shares"])).toEqual(["1", "2", "3"]);
    const some = fillPersonAnswers({ items, fields, answers: { "repeat.contacts.transferor": { "mei ling tan#2": { "@include": "yes", shares: "3" }, "ravi menon": { shares: "2" } } }, shared: {} });
    expect(some.issues).toEqual([]);
    expect(some.items["repeat.contacts.transferor"]?.map((item) => item.values["item.shares"])).toEqual(["3"]);
  });

  it("asks for answers only from the people who are listed", () => {
    const result = fillPersonAnswers({ items, fields, answers: { "repeat.contacts.transferor": { "ravi menon": { "@include": "yes" } } }, shared: {} });
    expect(result.issues.map((issue) => issue.message)).toEqual(["Missing for Ravi Menon (Transferor): Shares transferred."]);
    expect(result.items["repeat.contacts.transferor"]).toHaveLength(1);
  });
});

describe("filling a Word file with each person's answers", () => {
  it("escapes characters that mean something in XML, and keeps the file readable", async () => {
    const body = section("repeat.contacts.transferor", "<w:p>" + field("item.certificate_no") + "</w:p>");
    const fields = { "repeat.contacts.transferor": [{ key: "certificate_no", label: "Certificate no", type: "text" as const, required: false, totalOf: null }] };
    const filled = fillPersonAnswers({ items: { "repeat.contacts.transferor": [person("Mei Ling Tan")] }, fields, answers: { "repeat.contacts.transferor": { "mei ling tan": { certificate_no: 'A&B <1> "x" ]]>' } } }, shared: {} });
    const result = await fillOakDoc(await docx(body), { values: {}, dates: {}, items: filled.items });
    const xml = await (await JSZip.loadAsync(result.bytes)).file("word/document.xml")!.async("string");
    expect(xml).toContain("A&amp;B &lt;1&gt;");
    expect(xml).not.toContain("<1>");
    expect(xml).toContain("]]&gt;");
  });

  it("prints each person's own answer in their copy of the section, and decides conditions on it", async () => {
    const body = section("repeat.contacts.transferor", "<w:p><w:r><w:t>Transferor </w:t></w:r>" + field("contact.name") + "<w:r><w:t> transfers </w:t></w:r>" + field("item.shares") + "<w:r><w:t> shares, certificate </w:t></w:r>" + field("item.certificate_no") + "</w:p>");
    const items = { "repeat.contacts.transferor": [person("Mei Ling Tan"), person("Ravi Menon")] };
    const fields = { "repeat.contacts.transferor": [shares, { key: "certificate_no", label: "Certificate no", type: "text" as const, required: false, totalOf: null }] };
    const filled = fillPersonAnswers({ items, fields, answers: { "repeat.contacts.transferor": { "mei ling tan": { shares: "60", certificate_no: "C-1" }, "ravi menon": { shares: "40" } } }, shared: { "custom.total_shares": "100" } });
    expect(filled.issues).toEqual([]);
    const result = await fillOakDoc(await docx(body), { values: {}, dates: {}, items: filled.items });
    const out = await text(result.bytes);
    expect(out).toContain("Transferor |Mei Ling Tan| transfers |60| shares, certificate |C-1|");
    expect(out).toContain("Transferor |Ravi Menon| transfers |40| shares, certificate |");
    expect(result.blankedTags).toEqual([]);
  });
});
