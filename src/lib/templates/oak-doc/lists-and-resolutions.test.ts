import JSZip from "jszip";
import { describe, expect, it } from "vitest";
import { buildOakDocAddress } from "./build-oak-doc-address";
import { buildOakDocDates } from "./build-oak-doc-dates";
import { buildOakDocListItems } from "./build-oak-doc-list-items";
import { buildOakDocValues } from "./build-oak-doc-values";
import { fillOakDoc } from "./fill-oak-doc";
import { firstFinancialYearEnd } from "./first-financial-year-end";
import { formatLetterAddress } from "./format-letter-address";
import { parseResolutionItems } from "./parse-resolution-items";
import { readOakDocAskedTags } from "./read-oak-doc-asked-tags";
import type { OakDocPeople, OakDocPerson } from "./oak-doc-types";
import { wordTemplateNeedsText } from "./word-template-needs-text";

const NS = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:w14="http://schemas.microsoft.com/office/word/2010/wordml" xmlns:w15="http://schemas.microsoft.com/office/word/2012/wordml"';
let counter = 2000;

function field(tag: string): string {
  counter += 1;
  return '<w:sdt><w:sdtPr><w:alias w:val="Field"/><w:tag w:val="' + tag + '"/><w:id w:val="' + counter + '"/></w:sdtPr><w:sdtContent><w:r><w:t>{{' + tag + '}}</w:t></w:r></w:sdtContent></w:sdt>';
}
function para(inner: string): string {
  return "<w:p>" + inner + "</w:p>";
}
function section(tag: string, inner: string): string {
  counter += 2;
  return '<w:sdt><w:sdtPr><w:tag w:val="' + tag + '"/><w:id w:val="' + counter + '"/><w15:repeatingSection/></w:sdtPr><w:sdtContent><w:sdt><w:sdtPr><w:id w:val="' + (counter + 1) + '"/><w15:repeatingSectionItem/></w:sdtPr><w:sdtContent>' + inner + "</w:sdtContent></w:sdt></w:sdtContent></w:sdt>";
}
async function docx(body: string): Promise<Uint8Array> {
  const zip = new JSZip();
  zip.file("word/document.xml", '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document ' + NS + "><w:body>" + body + "</w:body></w:document>");
  return zip.generateAsync({ type: "uint8array" });
}
async function xmlOf(bytes: Uint8Array): Promise<string> {
  return (await JSZip.loadAsync(bytes)).file("word/document.xml")!.async("string");
}
const person = (name: string, rawRole: string, extra: Partial<OakDocPerson> = {}): OakDocPerson => ({
  name, role: rawRole, rawRole, email: "", phone: "", address: "", identificationNumber: "", idLabel: "ID no.", isCorporate: false, nationality: "", appointmentDate: null, ...extra,
});
const noFill = { values: {}, dates: {}, items: {} };

describe("numbered resolutions", () => {
  const slot = '<w:sdt><w:sdtPr><w:tag w:val="resolution.items"/><w:id w:val="9"/></w:sdtPr><w:sdtContent><w:p><w:pPr><w:jc w:val="both"/><w:ind w:left="720"/></w:pPr><w:r><w:rPr><w:rFonts w:ascii="Arial"/></w:rPr><w:t>Resolutions go here</w:t></w:r></w:p></w:sdtContent></w:sdt>';
  const typed = "ABC Pte Ltd resolutions\n## APPOINTMENT OF DIRECTOR\nRESOLVED that Alex Tan is appointed.\n\nSecond paragraph\nwith a line break.\n## APPROVAL OF ACCOUNTS\nRESOLVED that the accounts are approved.";

  it("parses the typed text into a subject and resolutions", () => {
    const parsed = parseResolutionItems(typed);
    expect(parsed.subject).toBe("ABC Pte Ltd resolutions");
    expect(parsed.sections.map((item) => item.heading)).toEqual(["APPOINTMENT OF DIRECTOR", "APPROVAL OF ACCOUNTS"]);
    expect(parsed.sections[0]?.body).toContain("Second paragraph");
    expect(parseResolutionItems("no headings").sections).toEqual([]);
  });

  it("replaces the slot with a bold subject, numbered bold headings with a tab, and the text as paragraphs in the slot's formatting", async () => {
    const result = await fillOakDoc(await docx(para("<w:r><w:t>Before</w:t></w:r>") + slot), { ...noFill, values: { "resolution.items": typed } });
    const xml = await xmlOf(result.bytes);
    expect(xml).not.toContain("Resolutions go here");
    expect(xml).not.toContain("resolution.items");
    expect(xml.indexOf("Before")).toBeLessThan(xml.indexOf("ABC Pte Ltd resolutions"));
    expect(xml).toContain("<w:t>1.</w:t>");
    expect(xml).toContain("<w:t>2.</w:t>");
    expect(xml).toContain("<w:tab/>");
    expect(xml).toContain('<w:tab w:val="left" w:pos="720"/>');
    expect(xml).toContain("<w:b/>");
    expect(xml.match(/<w:jc w:val="both"\/>/g)?.length).toBeGreaterThanOrEqual(6);
    expect(xml).toContain('<w:rFonts w:ascii="Arial"/>');
    expect(xml).toContain("<w:br/>");
    expect(xml.indexOf("APPOINTMENT OF DIRECTOR")).toBeLessThan(xml.indexOf("Second paragraph"));
    expect(xml.indexOf("Second paragraph")).toBeLessThan(xml.indexOf("APPROVAL OF ACCOUNTS"));
    expect(result.unresolvedTags).toEqual([]);
  });

  it("leaves the slot and lists it as missing when no resolutions were typed", async () => {
    const result = await fillOakDoc(await docx(slot), { ...noFill, values: { "resolution.items": "" } });
    expect(await xmlOf(result.bytes)).toContain("Resolutions go here");
    expect(result.unresolvedTags).toEqual(["resolution.items"]);
  });

  it("asks for the resolutions only on a resolution template, and for the resolution date wherever it is used", () => {
    const json = { oakDoc: { storageKey: "k", sha256: "a".repeat(64), fieldTags: ["resolution.date", "company.name"] } };
    expect(readOakDocAskedTags(json, "RESOLUTION")).toEqual(["resolution.date", "resolution.items"]);
    expect(readOakDocAskedTags(json, "LETTER")).toEqual(["resolution.date"]);
  });

  it("prints the resolution date typed in the wizard as 1 Dec 2026, in the pattern the field asks for", async () => {
    const base = { data: {}, askedTags: ["resolution.date"], generatedBy: null, directorCount: 0, shareholderCount: 0 };
    expect(buildOakDocValues({ ...base, master: { "resolution.date": "2026-12-01" } })["resolution.date"]).toBe("1 Dec 2026");
    expect(buildOakDocValues({ ...base, master: { "resolution.date": "1 December 2026" } })["resolution.date"]).toBe("1 Dec 2026");
    expect(buildOakDocValues({ ...base, master: { "resolution.date": "soon" } })["resolution.date"]).toBe("soon");
    expect(buildOakDocDates({ incorporationDate: null, today: new Date(), master: { "resolution.date": "2026-12-01" } })["resolution.date"]).toBe("2026-12-01");
  });
});

describe("contact, officer, signer and representative lists", () => {
  const people: OakDocPeople = {
    contacts: [person("Jo Lim", "Accountant", { email: "jo@example.com", phone: "+65 6000 0000", isCorporate: false, identificationNumber: "S••••567A", idLabel: "NRIC no." }), person("Acme Pte Ltd", "Auditor", { isCorporate: true, idLabel: "UEN" })],
    officers: [person("Mei Tan", "SECRETARY", { role: "Secretary", personKey: "contact:c1" }), person("Mei Tan", "DIRECTOR", { role: "Director", personKey: "contact:c1" }), person("Sam Ong", "CEO", { role: "Ceo", personKey: "officer:o3" }), person("Alex Tan", "DIRECTOR", { role: "Director", personKey: "officer:o4" }), person("Alex Tan", "DIRECTOR", { role: "Director", personKey: "officer:o5" })],
    signers: [person("Alex Tan", "DIRECTOR", { role: "Director", email: "alex@example.com" })],
    representatives: [person("Mei Tan", "SECRETARY", { role: "Secretary", email: "mei@example.com", phone: "+65 6111 1111" })],
  };
  const tags = ["repeat.contacts", "repeat.contacts.corporate-secretary", "repeat.officers", "repeat.officers.secretary+ceo", "repeat.signers", "repeat.authorisedRepresentatives", "repeat.directors", "company.name"];
  const items = buildOakDocListItems(tags, people);

  it("builds a list for each list tag it knows, and none for other tags", () => {
    expect(Object.keys(items).sort()).toEqual(["repeat.authorisedRepresentatives", "repeat.contacts", "repeat.contacts.corporate-secretary", "repeat.officers", "repeat.officers.secretary+ceo", "repeat.signers"]);
  });
  it("lists the company's contacts with their details, a phone after the email", () => {
    expect(items["repeat.contacts"]?.map((item) => item.values["contact.name"])).toEqual(["Jo Lim", "Acme Pte Ltd"]);
    expect(items["repeat.contacts"]?.[0]?.values).toMatchObject({ "contact.email": "jo@example.com", "contact.phoneAfterEmail": " / +65 6000 0000", "contact.idLabel": "NRIC no.", "contact.isCorporate": "" });
    expect(items["repeat.contacts"]?.[1]?.values["contact.isCorporate"]).toBe("Yes");
    expect(items["repeat.contacts.corporate-secretary"]).toHaveLength(2);
  });
  // Regression (M1b): the second of two officers of one name was left out of the paper.
  it("lists each officer once, by person and not by name, limited to the roles in the tag", () => {
    expect(items["repeat.officers"]?.map((item) => item.values["officer.name"])).toEqual(["Mei Tan", "Sam Ong", "Alex Tan", "Alex Tan"]);
    expect(items["repeat.officers.secretary+ceo"]?.map((item) => item.values["officer.name"])).toEqual(["Mei Tan", "Sam Ong"]);
  });
  it("lists the agreement's signers and authorised representatives", () => {
    expect(items["repeat.signers"]?.[0]?.values).toMatchObject({ "signer.name": "Alex Tan", "signer.role": "Director", "signer.email": "alex@example.com" });
    expect(items["repeat.authorisedRepresentatives"]?.[0]?.values).toMatchObject({ "authorisedRepresentative.name": "Mei Tan", "authorisedRepresentative.phoneAfterEmail": " / +65 6111 1111" });
  });

  it("fills a repeating officers section, with a condition on whether the contact is a company", async () => {
    const body = section("repeat.officers.secretary+ceo", para(field("officer.name") + field("officer.role")));
    const result = await fillOakDoc(await docx(body), { ...noFill, items });
    const xml = await xmlOf(result.bytes);
    expect(xml).toContain("Mei Tan");
    expect(xml).toContain("Sam Ong");
    expect(xml).not.toContain("Alex Tan");
    expect(xml).toContain("Ceo");
    expect(result.unresolvedTags).toEqual([]);
  });

  it("fills a signers section and an authorised representatives section", async () => {
    const body = section("repeat.signers", para(field("signer.name"))) + section("repeat.authorisedRepresentatives", para(field("authorisedRepresentative.name") + field("authorisedRepresentative.phone")));
    const xml = await xmlOf((await fillOakDoc(await docx(body), { ...noFill, items })).bytes);
    expect(xml).toContain("Alex Tan");
    expect(xml).toContain("+65 6111 1111");
  });
});

describe("company address parts and company details", () => {
  const address = { block: "123", streetName: "Sample Street", level: "#01", unit: "02", buildingName: "Sample Building", postalCode: "123456", country: "SINGAPORE" };
  it("lays the registered address out for a letter", () => {
    expect(formatLetterAddress({ block: "123", street: "Sample Street", level: "01", unit: "02", building: "Sample Building", postalCode: "123456", country: "SINGAPORE" })).toBe("Sample Building\n123 Sample Street, #01-02\nSingapore  123456");
    expect(formatLetterAddress({})).toBeNull();
  });
  it("gives each part and the letter form", () => {
    expect(buildOakDocAddress(address)).toEqual({
      "company.address.block": "123",
      "company.address.street": "Sample Street",
      "company.address.level": "#01",
      "company.address.unit": "02",
      "company.address.building": "Sample Building",
      "company.address.postalCode": "123456",
      "company.address.letter": "Sample Building\n123 Sample Street, #01-02\nSingapore  123456",
    });
    expect(buildOakDocAddress(null)).toEqual({});
  });
  it("prints the letter address on several lines in the document", async () => {
    const result = await fillOakDoc(await docx(para(field("company.address.letter") + field("company.address.postalCode"))), { ...noFill, values: buildOakDocAddress(address) });
    const xml = await xmlOf(result.bytes);
    expect(xml).toContain("Sample Building</w:t><w:br/><w:t>123 Sample Street, #01-02</w:t><w:br/><w:t>Singapore  123456</w:t>");
    expect(xml).toContain("<w:t>123456</w:t>");
  });
  it("works out the first financial year end", () => {
    expect(firstFinancialYearEnd("2026-03-02", 31, 12)).toBe("2026-12-31");
    expect(firstFinancialYearEnd("2026-03-02", 28, 2)).toBe("2027-02-28");
    expect(firstFinancialYearEnd("2026-03-02", 31, 4)).toBe("2026-04-30");
    expect(firstFinancialYearEnd(null, 31, 12)).toBeNull();
    expect(firstFinancialYearEnd("2026-03-02", null, 12)).toBeNull();
  });
});

describe("readiness text", () => {
  it("says Ready or what is needed", () => {
    expect(wordTemplateNeedsText([])).toBe("Ready");
    expect(wordTemplateNeedsText(["other Word sections", "per-person answers"])).toBe("Needs: other Word sections and per-person answers");
  });
});
