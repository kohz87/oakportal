import { describe, expect, it } from "vitest";
import { blockText } from "@/lib/templates/block-text";
import { findTemplateDocProblem } from "@/lib/templates/sections/find-template-doc-problem";
import { fieldsBySection } from "@/lib/templates/sections/fields-by-section";
import { listSections } from "@/lib/templates/sections/list-sections";
import type { OakDocCondition } from "@/lib/templates/oak-doc/oak-doc-types";
import { compareConvertedWords } from "./compare-converted-words";
import { convertOakDoc } from "./convert-oak-doc";
import { wordSample } from "../../../../../tests/helpers/word-sample";

const W = wordSample();

async function convert(body: string, conditions: Record<string, OakDocCondition> = {}, parts: Record<string, string> = {}) {
  const bytes = await W.file(body, conditions, parts);
  let id = 0;
  const made = await convertOakDoc(bytes, () => "s" + ++id);
  expect(findTemplateDocProblem(made.doc)).toBeNull();
  return { ...made, codes: made.notes.map((note) => note.code), words: await compareConvertedWords(bytes, made), sections: listSections(made.doc) };
}
const FEES = { fees: { field: "custom.fees", operator: "truthy" as const } };

describe("text, lists and tables", () => {
  it("keeps fields, marks, alignment, headings and line breaks", async () => {
    const styles = '<w:styles NS><w:style w:styleId="H"><w:name w:val="heading 2"/><w:rPr><w:b/></w:rPr></w:style><w:style w:styleId="Q"><w:name w:val="Quote"/><w:basedOn w:val="B"/></w:style><w:style w:styleId="B"><w:name w:val="Base"/><w:rPr><w:i/></w:rPr></w:style></w:styles>';
    const { doc, words, notes } = await convert(
      W.text("Notice", '<w:pStyle w:val="H"/><w:jc w:val="center"/>') + W.p(W.run("To ") + W.field("company.name", "Company", "<w:b/>") + W.run(", hello") + "<w:r><w:br/></w:r>" + W.run("there", '<w:u w:val="single"/><w:b w:val="0"/>'), '<w:jc w:val="both"/>') + W.text("said", '<w:pStyle w:val="Q"/>'),
      {},
      { "word/styles.xml": styles },
    );
    expect(doc.content).toEqual([
      { type: "heading", attrs: { level: 2, textAlign: "center", look: { before: 0, after: 0 } }, content: [{ type: "text", text: "Notice", marks: [{ type: "textStyle", attrs: { fontFamily: null, fontSize: "10pt" } }] }] },
      {
        type: "paragraph",
        attrs: { textAlign: "justify" },
        content: [{ type: "text", text: "To " }, { type: "text", text: "{{company.name}}", marks: [{ type: "bold" }] }, { type: "text", text: ", hello" }, { type: "hardBreak" }, { type: "text", text: "there", marks: [{ type: "underline" }] }],
      },
      { type: "paragraph", content: [{ type: "text", text: "said", marks: [{ type: "italic" }] }] },
    ]);
    expect(notes).toEqual([]);
    expect(words).toMatchObject({ ran: true, same: true });
  });

  it("makes lists of numbered and bulleted lines, one inside another, going on after other text", async () => {
    const line = (text: string, level: number) => W.text(text, '<w:numPr><w:ilvl w:val="' + level + '"/><w:numId w:val="7"/></w:numPr>');
    const numbering = '<w:numbering NS><w:abstractNum w:abstractNumId="1"><w:lvl w:ilvl="0"><w:start w:val="1"/><w:numFmt w:val="decimal"/><w:lvlText w:val="%1."/></w:lvl><w:lvl w:ilvl="1"><w:numFmt w:val="lowerLetter"/><w:lvlText w:val="%2)"/></w:lvl></w:abstractNum><w:num w:numId="7"><w:abstractNumId w:val="1"/></w:num></w:numbering>';
    const { doc, codes } = await convert(line("one", 0) + line("inner", 1) + line("two", 0) + W.text("between") + line("three", 0) + W.p(W.run("•") + "<w:r><w:tab/></w:r>" + W.field("custom.item")), {}, { "word/numbering.xml": numbering });
    const item = (text: string, ...more: object[]) => ({ type: "listItem", content: [{ type: "paragraph", content: [{ type: "text", text }] }, ...more] });
    expect(doc.content).toEqual([
      { type: "orderedList", content: [item("one", { type: "orderedList", content: [item("inner")] }), item("two")] },
      { type: "paragraph", content: [{ type: "text", text: "between" }] },
      { type: "orderedList", attrs: { start: 3 }, content: [item("three")] },
      { type: "bulletList", content: [item("{{custom.item}}")] },
    ]);
    expect(codes).toEqual(["number-style"]);
  });

  it("keeps cells that reach across columns and down rows", async () => {
    const cell = (text: string, format = "") => "<w:tc><w:tcPr>" + format + "</w:tcPr>" + W.text(text) + "</w:tc>";
    const { doc, codes, words } = await convert(W.table([W.row([cell("wide", '<w:gridSpan w:val="2"/>')], "<w:tblHeader/>"), W.row([cell("tall", '<w:vMerge w:val="restart"/>'), cell("a")]), W.row([cell("", "<w:vMerge/>"), cell("b")])]));
    const rows = doc.content![0]!.content!;
    expect(rows[0]!.content![0]).toMatchObject({ type: "tableHeader", attrs: { colspan: 2 } });
    expect(rows[1]!.content![0]).toMatchObject({ type: "tableCell", attrs: { rowspan: 2 } });
    expect(rows[2]!.content).toHaveLength(1);
    expect(codes).toEqual([]);
    expect(words.same).toBe(true);
  });
});

describe("conditions and repeats", () => {
  it("makes a section with a rule of a condition around whole paragraphs, off for a blank", async () => {
    const { sections, words, codes } = await convert(W.text("Always") + W.when("fees", W.text("Fees of ") + W.p(W.field("custom.fees"))) + W.text("") + W.text("After"), FEES);
    expect(sections.map(({ attrs }) => [attrs.title, attrs.use, attrs.rule])).toEqual([
      ["Always", "required", null],
      ["Fees of", "off", { field: "custom.fees", op: "truthy" }],
      ["After", "required", null],
    ]);
    expect(codes).toEqual([]);
    expect(words).toMatchObject({ same: true, cases: 3 });
  });

  it("makes one section of the list of a numbered heading and the people under it", async () => {
    const list = W.repeat("repeat.officers.secretary", W.p(W.field("officer.name") + W.run(" is appointed.")));
    const { sections, words } = await convert(W.text("RESOLVED THAT:") + W.text("1. APPOINTMENT OF SECRETARY") + list + W.text("Present were") + W.repeat("repeat.directors", W.p(W.field("director.name"))));
    expect(sections.map(({ attrs }) => attrs.partOf ?? null)).toEqual([null, null, sections[1]!.attrs.id, null, null]);
    expect(sections[1]!.attrs).toMatchObject({ title: "1. APPOINTMENT OF SECRETARY", repeat: null });
    expect(words.same).toBe(true);
  });

  it("gives the default Word gives for a blank: on for “is not X” and for “is blank”", async () => {
    const { sections, words } = await convert(W.when("not", W.text("Solvent")) + W.when("none", W.text("No fees")) + W.p(W.when("not", W.run("in one line"))), {
      not: { field: "custom.solvency", operator: "notEquals", value: "Not applicable" },
      none: { field: "custom.fees", operator: "equals", value: "" },
    });
    expect(sections.map(({ attrs }) => attrs.use)).toEqual(["on", "on", "on"]);
    expect(words).toMatchObject({ ran: true, same: true });
  });

  it("repeats a section for each director, shareholder and contact, and asks nothing for their fields", async () => {
    const { doc, sections, words, repeats, codes } = await convert(
      W.repeat("repeat.directors", W.p(W.field("director.name")) + W.text("Director")) + W.repeat("repeat.shareholders", W.p(W.field("shareholder.name"))) + W.repeat("repeat.contacts.transferor", W.p(W.field("contact.name") + W.run(" gives ") + W.field("item.shares"))) + W.p(W.field("custom.place")),
    );
    expect(sections.map(({ attrs }) => [attrs.title, attrs.repeat])).toEqual([["Directors", "directors"], ["Shareholders", "shareholders"], ["Transferor", "contacts"], ["Place", null]]);
    expect(Object.values(repeats)).toEqual(["repeat.directors", "repeat.shareholders", "repeat.contacts.transferor"]);
    expect(fieldsBySection(doc).map((use) => use.key)).toEqual(["custom.place"]);
    expect(codes).toEqual([]);
    expect(words.same).toBe(true);
  });

  it("cuts a table where rows repeat or have a condition, keeping every word", async () => {
    const person = W.row([W.p(W.field("shareholder.name")), W.p(W.field("shareholder.numberOfShares"))]);
    const { doc, sections, words, codes } = await convert(W.table([W.row([W.text("Name"), W.text("Shares")], "<w:tblHeader/>"), W.repeat("repeat.shareholders", person), W.when("fees", W.row([W.text("Fees"), W.p(W.field("custom.fees"))])), W.row([W.text("Total"), W.p(W.field("custom.total"))])]), FEES);
    expect(sections.map(({ attrs }) => [attrs.repeat, attrs.use])).toEqual([[null, "required"], ["shareholders", "required"], [null, "off"], [null, "required"]]);
    expect(doc.content!.every((section) => section.content![0]!.type === "table")).toBe(true);
    expect(codes).toEqual(["table-split"]);
    expect(words.same).toBe(true);
  });

  it("repeats for everybody who holds a post, as the Word file does", async () => {
    const { sections, fields, codes, words } = await convert(W.repeat("repeat.officers.secretary", W.p(W.field("officer.name") + W.run(", Secretary"))));
    expect(fields).toEqual([{ tag: "officer.name", key: "officer.name", list: "repeat.officers.secretary", count: 1 }]);
    expect(sections[0]!.attrs).toMatchObject({ repeat: "officers", posts: ["secretary"] });
    expect(codes).toEqual([]);
    // Tried with one, two and three holders of the post.
    expect(words).toMatchObject({ ran: true, same: true, cases: 3 });
  });

  it("makes a repeated section of the numbered resolutions, under a section for their subject line", async () => {
    const { sections, words, codes } = await convert(W.text("RESOLVED") + W.control("resolution.items", W.text("[Numbered resolutions]")) + W.text("Signed"));
    expect(sections[1]!.attrs).toMatchObject({ title: "Resolution subject line", repeat: null, rule: { field: "resolution.subjectLine", op: "truthy" } });
    expect(sections[2]!.attrs).toMatchObject({ title: "Resolution", repeat: "resolutions", numbered: true, numberStop: true });
    expect(codes).toEqual([]);
    expect(words.same).toBe(true);
  });

  it("starts a section on a new page where Word breaks the page", async () => {
    const { sections } = await convert(W.text("One") + W.p('<w:r><w:br w:type="page"/></w:r>') + W.text("Two") + W.text("Three", "<w:pageBreakBefore/>"));
    expect(sections.map(({ attrs }) => [attrs.title, attrs.pageBreakBefore])).toEqual([["One", false], ["Two", true], ["Three", true]]);
  });
});

describe("what does not carry over", () => {
  // Fault 3 of the review of round 4.
  it("notes a field about a listed person that Oakportal has not, and leaves it out as Word does", async () => {
    const { notes } = await convert(W.repeat("repeat.shareholders", W.p(["shareholder.name", "shareholder.address", "shareholder.something", "item.shares"].map((tag) => W.field(tag)).join(""))) + W.repeat("repeat.officers.secretary", W.p(W.field("officer.name") + W.field("officer.phone") + W.field("officer.adress"))));
    expect(notes.map((note) => [note.part, note.code, note.tag])).toEqual([["changed", "person-field-unknown", "shareholder.something"], ["changed", "person-field-unknown", "officer.adress"]]);
  });

  it("reports a condition it cannot make a rule of, keeps the text, and shows the words differ", async () => {
    const person = { corp: { field: "director.isCorporate", operator: "truthy" as const }, number: { field: "director.identificationNumber", operator: "equals" as const, value: "S1234567D" } };
    const cases: [string, string][] = [
      ["condition-sentence", W.p(W.run("Paid ") + W.when("fees", W.run("in full")) + W.run(" today"))],
      ["condition-cell", W.table([W.row([W.when("fees", W.text("in full"))])])],
      ["condition-nested", W.when("other", W.when("fees", W.text("in full")) + W.text("more"))],
      ["condition-person", W.repeat("repeat.shareholders", W.when("corp", W.text("in full")) + W.p(W.field("shareholder.name")))],
      ["condition-person", W.repeat("repeat.directors", W.when("number", W.text("in full")) + W.p(W.field("director.name")))],
    ];
    for (const [code, body] of cases) {
      const { codes, words, doc } = await convert(body, { ...FEES, ...person, other: { field: "custom.other", operator: "truthy" } });
      expect(codes, code).toEqual([code]);
      expect(blockText(doc), code).toContain("in full");
      expect(words.same, code).toBe(false);
      expect(words.differences.some((one) => one.oakportal.includes("in full")), code).toBe(true);
    }
  });

  it("makes a section with a rule per person of “if this one is a company”, printed person by person as in Word", async () => {
    const signed = (kind: string) =>
      W.repeat("repeat." + kind + "s", W.p(W.field(kind + ".name")) + W.when("person", W.text("Signed by the holder")) + W.when("corp", W.text("Signed by its director")) + W.when("fees", W.text("Fees agreed")) + W.text("Date"));
    for (const kind of ["director", "shareholder", "contact"]) {
      const { sections, codes, words } = await convert(signed(kind), { ...FEES, corp: { field: kind + ".isCorporate", operator: "truthy" }, person: { field: kind + ".isCorporate", operator: "equals", value: "" } });
      expect(sections.map(({ attrs }) => [attrs.repeat, attrs.use, attrs.rule])).toEqual([
        [kind + "s", "required", null],
        [kind + "s", "required", { field: kind + ".isCorporate", op: "equals", value: "" }],
        [kind + "s", "required", { field: kind + ".isCorporate", op: "truthy" }],
        [kind + "s", "off", { field: "custom.fees", op: "truthy" }],
        [kind + "s", "required", null],
      ]);
      expect(new Set(sections.map(({ attrs }) => attrs.title)).size).toBe(1);
      expect(codes).toEqual([]);
      expect(words).toMatchObject({ ran: true, same: true });
    }
  });

  it("keeps two lists of the same people apart, one after the other as in Word", async () => {
    const one = (text: string) => W.repeat("repeat.directors", W.p(W.run(text) + W.field("director.name")));
    const { doc, codes, words } = await convert(one("Present: ") + one("Signed: "));
    expect(doc.content!.map((node) => node.type)).toEqual(["oakSection", "paragraph", "oakSection"]);
    expect(codes).toEqual(["repeat-apart"]);
    expect(words.same).toBe(true);
  });

  it("follows a condition around everything a list repeats", async () => {
    const { sections, codes, words } = await convert(W.repeat("repeat.directors", W.when("fees", W.p(W.field("director.name")))), FEES);
    expect(sections[0]!.attrs).toMatchObject({ repeat: "directors", use: "off", rule: { field: "custom.fees", op: "truthy" } });
    expect(codes).toEqual([]);
    expect(words.same).toBe(true);
  });

  it("never lets a condition on the printed words of a code match, as in Word", async () => {
    const { sections, codes } = await convert(W.when("type", W.text("Private")), { type: { field: "company.entityType", operator: "equals", value: "Private limited" } });
    expect(sections[0]!.attrs).toMatchObject({ use: "off", rule: null });
    expect(codes).toEqual(["condition-never"]);
  });

  it("reports pictures, text boxes, footnotes, contents, tracked changes, columns, headers and an agreement's lists", async () => {
    const text = W.run("text");
    const cases: [string, string][] = [
      ["picture", W.p(text + "<w:r><w:drawing/></w:r>")],
      ["picture", W.p(text + "<w:r><mc:AlternateContent><mc:Choice><w:txbxContent>" + W.text("boxed") + "</w:txbxContent></mc:Choice></mc:AlternateContent></w:r>")],
      ["footnote", W.p(text + '<w:r><w:footnoteReference w:id="2"/></w:r>')],
      ["word-code", W.p(text + '<w:r><w:instrText> TOC \\o "1-3" </w:instrText></w:r>')],
      ["tracked-change", W.p(text + "<w:ins>" + W.run(" new") + "</w:ins><w:del><w:r><w:delText>old</w:delText></w:r></w:del>")],
      ["columns", W.p(text) + '<w:sectPr><w:cols w:num="2"/></w:sectPr>'],
      ["small-capitals", W.p(text + W.run("Small", "<w:smallCaps/>"))],
      ["text-colour", W.p(text + W.run("Red", '<w:color w:val="FF8800"/>'))],
      ["shading", W.p(text + W.run("Marked", '<w:highlight w:val="yellow"/>'))],
      ["tab", W.p(text + "<w:r><w:tab/></w:r>" + text, '<w:tabs><w:tab w:val="right" w:pos="9000"/></w:tabs>')],
      ["line-look", W.text("Signed", '<w:pBdr><w:bottom w:val="wave" w:sz="4"/></w:pBdr>')],
      ["date-format", W.p(text + W.field("custom.day_date", "Day", "", '<w:date><w:dateFormat w:val="yyyy, MMMM; dd"/></w:date>'))],
      ["no-source", W.p(text + W.field("company.nothing"))],
      ["partial", W.control("oakdoc.partial:abc", W.p(text))],
      ["signature-marker", W.p(text + W.control("oakdoc.signature.v2.witness", W.run("sign")))],
      ["slot-in-line", W.p(text + W.control("agreement.feeTable", text))],
      ["braces", W.text("{{company.name}}")],
      ["hidden-text", W.p(text + W.run("secret", "<w:vanish/>"))],
      ["emptied-field", W.p(text + W.field("custom.gone", "Gone", "", "<w:showingPlcHdr/>"))],
    ];
    for (const [code, body] of cases) expect((await convert(body)).codes, code).toContain(code);
    const parts = '<w:styles NS><w:style w:type="table" w:styleId="Parts"><w:tblStylePr w:type="firstRow"><w:tcPr><w:tcBorders><w:bottom w:val="single"/></w:tcBorders></w:tcPr></w:tblStylePr></w:style></w:styles>';
    expect((await convert('<w:tbl><w:tblPr><w:tblStyle w:val="Parts"/></w:tblPr>' + W.row([W.p(text)]) + "</w:tbl>", {}, { "word/styles.xml": parts })).codes).toContain("table-lines");
    const headed = await convert(W.text("Body"), {}, { "word/header1.xml": "<w:hdr NS>" + W.p(W.run("Firm ") + W.field("company.uen")) + "</w:hdr>" });
    expect(headed.notes.map((note) => [note.code, note.tag])).toEqual([["header-footer", undefined], ["header-field", "company.uen"]]);
    expect(headed.words.same).toBe(true);
  });

  it("shows words that are lost, and says when Word itself could not fill the file", async () => {
    const boxed = await convert(W.p(W.run("seen ") + "<w:r><w:pict><w:txbxContent>" + W.text("boxed words") + "</w:txbxContent></w:pict></w:r>"));
    expect(boxed.words.differences).toEqual([{ when: "Everything is filled in", word: expect.stringContaining("boxed words"), oakportal: "" }]);
    const shared = await convert(W.p(W.run("Fees: ") + W.control("agreement.feeTable", W.run("fees"))));
    expect(shared.words).toMatchObject({ ran: false, same: false, problem: expect.stringContaining("shares its line with other text") });
  });

  it("refuses a file that is not Word, or is nested too deeply", async () => {
    await expect(convertOakDoc(new Uint8Array([1, 2, 3]), () => "s1")).rejects.toThrow("not a Word document");
    await expect(convertOakDoc(await W.file("<w:p>".repeat(1100) + "</w:p>".repeat(1100)), () => "s1")).rejects.toThrow("too complex");
  });
});
