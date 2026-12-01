import JSZip from "jszip";
import { describe, expect, it } from "vitest";
import { fillOakDoc } from "./fill-oak-doc";
import type { OakDocAgreement } from "./oak-doc-agreement-types";
import { scanOakDocFile } from "./scan-oak-doc-file";

const NS = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:w14="http://schemas.microsoft.com/office/word/2010/wordml" xmlns:w15="http://schemas.microsoft.com/office/word/2012/wordml"';
let counter = 6000;
const id = () => String((counter += 1));
const block = (tag: string, inner: string) => '<w:sdt><w:sdtPr><w:tag w:val="' + tag + '"/><w:id w:val="' + id() + '"/></w:sdtPr><w:sdtContent>' + inner + "</w:sdtContent></w:sdt>";
const field = (tag: string) => '<w:sdt><w:sdtPr><w:alias w:val="' + tag + '"/><w:tag w:val="' + tag + '"/><w:id w:val="' + id() + '"/></w:sdtPr><w:sdtContent><w:r><w:t>{{' + tag + "}}</w:t></w:r></w:sdtContent></w:sdt>";
const para = (inner: string, props = "") => "<w:p>" + (props ? "<w:pPr>" + props + "</w:pPr>" : "") + inner + "</w:p>";
const run = (value: string) => "<w:r><w:t>" + value + "</w:t></w:r>";
const cell = (inner: string) => "<w:tc><w:tcPr><w:tcW w:w=\"3000\" w:type=\"dxa\"/></w:tcPr>" + inner + "</w:tc>";
async function docx(body: string): Promise<Uint8Array> {
  const zip = new JSZip();
  zip.file("word/document.xml", '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document ' + NS + "><w:body>" + body + "</w:body></w:document>");
  return zip.generateAsync({ type: "uint8array" });
}
const xmlOf = async (bytes: Uint8Array) => (await JSZip.loadAsync(bytes)).file("word/document.xml")!.async("string");
const textOf = async (bytes: Uint8Array) => (await xmlOf(bytes)).replace(/<[^>]+>/g, "|").replace(/\|+/g, "|");

const agreement: OakDocAgreement = {
  entities: [{ id: "c1", name: "Kopi Lane Holdings Pte Ltd", uen: "201812345K" }, { id: "c2", name: "Harbour Row Pte Ltd", uen: "202011111A" }],
  services: [
    {
      id: "s1",
      name: "Corporate secretarial",
      html: "<h2>Corporate secretarial</h2><p>We will <strong>keep</strong> the <em>registers</em> &amp; file returns.</p><ul><li>Annual return</li><li>Minutes</li></ul>",
      fees: [{ entityId: "c1", description: "Corporate secretarial", amountText: "S$2,200.00 per year", wholeAmountText: "S$2,200 per year" }, { entityId: "c2", description: "Registered address", amountText: "S$300.00 per year", wholeAmountText: "S$300 per year" }],
    },
    {
      id: "s2",
      name: "Accounting",
      html: "<p>Monthly bookkeeping.</p><table><tr><th>Item</th><td>Detail</td></tr></table>",
      fees: [{ entityId: "c1", description: "Bookkeeping", amountText: "S$500.00 per month", wholeAmountText: "S$500 per month" }, { entityId: "c1", description: "Payroll", amountText: "S$80.00 per month", wholeAmountText: "S$80 per month" }],
    },
  ],
};

describe("an engagement letter's services, fees and companies", () => {
  it("is not an unsupported part, but needs an agreement to be filled", async () => {
    const bytes = await docx(block("agreement.serviceSections", para(run("Services go here"))));
    expect((await scanOakDocFile(bytes)).unsupportedTags).toEqual(["agreement.serviceSections"]);
    await expect(fillOakDoc(bytes, { values: {}, dates: {}, items: {} })).rejects.toThrow("can only be made for an agreement");
  });

  it("writes each service's wording in the slot's formatting, a service after the first on a new page", async () => {
    const slot = block("agreement.serviceSections", para(run("Services go here"), '<w:jc w:val="both"/><w:rPr><w:b/></w:rPr>').replace("<w:r>", '<w:r><w:rPr><w:rFonts w:ascii="Arial"/><w:sz w:val="20"/></w:rPr>'));
    const result = await fillOakDoc(await docx(para(run("Before")) + slot + para(run("After"))), { values: {}, dates: {}, items: {}, agreement });
    const xml = await xmlOf(result.bytes);
    expect(xml).not.toContain("Services go here");
    expect(xml).not.toContain("agreement.serviceSections");
    expect(xml.indexOf("Before")).toBeLessThan(xml.indexOf("Corporate secretarial"));
    expect(xml.indexOf("Monthly bookkeeping")).toBeLessThan(xml.indexOf("After"));
    expect(xml).toContain('<w:rFonts w:ascii="Arial"/>');
    expect(xml.match(/<w:jc w:val="both"\/>/g)?.length).toBeGreaterThan(3);
    expect(xml.match(/<w:pageBreakBefore\/>/g)?.length).toBe(1);
    expect(xml.indexOf("<w:pageBreakBefore/>")).toBeGreaterThan(xml.indexOf("Annual return"));
    const text = await textOf(result.bytes);
    expect(text).toContain("We will |keep| the |registers| &amp; file returns.");
    expect(text).toContain("• |Annual return");
    expect(text).toContain("Item|Detail");
    expect(xml).toContain("<w:b/>");
    expect(xml).toContain("<w:i/>");
    expect(xml).toContain("<w:tbl>");
  });

  it("starts every service on a new page when the slot's own paragraph does", async () => {
    const slot = block("agreement.serviceSections", para(run("Services go here"), "<w:pageBreakBefore/>"));
    const xml = await xmlOf((await fillOakDoc(await docx(slot), { values: {}, dates: {}, items: {}, agreement })).bytes);
    expect(xml.match(/<w:pageBreakBefore\/>/g)?.length).toBe(2);
  });

  it("builds the standard fee table when the slot holds no layout of its own", async () => {
    const result = await fillOakDoc(await docx(block("agreement.feeTable", para(run("Fees go here")))), { values: {}, dates: {}, items: {}, agreement });
    const xml = await xmlOf(result.bytes);
    expect(xml).not.toContain("Fees go here");
    const text = await textOf(result.bytes);
    expect(text).toContain("Description|Fee|");
    expect(text.indexOf("Kopi Lane Holdings Pte Ltd")).toBeLessThan(text.indexOf("Corporate secretarial|S$2,200.00 per year"));
    expect(text).toContain("Bookkeeping|S$500.00 per month|Payroll|S$80.00 per month");
    expect(text.indexOf("Payroll")).toBeLessThan(text.indexOf("Harbour Row Pte Ltd"));
    expect(text).toContain("Harbour Row Pte Ltd|Registered address|S$300.00 per year");
    expect(xml).toContain('<w:gridSpan w:val="2"/>');
  });

  const row = (tag: string, inner: string) => block(tag, "<w:tr>" + inner + "</w:tr>");
  const layout = (withChargeRow: boolean) =>
    block(
      "agreement.feeTable",
      "<w:tbl><w:tblPr/><w:tblGrid><w:gridCol w:w=\"6000\"/><w:gridCol w:w=\"3000\"/></w:tblGrid>" +
        row("agreement.feeTable.company", "<w:tc><w:p>" + field("agreement.feeTable.companyName") + "</w:p></w:tc><w:tc><w:p/></w:tc>") +
        "</w:tbl>",
    )
      .replace(
        "<w:tr><w:tc><w:p>" + field("agreement.feeTable.companyName").replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
        "<w:tr><w:tc><w:p>" + field("agreement.feeTable.companyName"),
      )
      .replace(
        /(<w:tr><w:tc><w:p><w:sdt>.*?agreement\.feeTable\.companyName.*?<\/w:sdt><\/w:p><\/w:tc><w:tc><w:p\/><\/w:tc>)<\/w:tr>/,
        (_all, head: string) =>
          head +
          "</w:tr>" +
          row(
            "agreement.feeTable.sowRow",
            cell(para(run("Statement of Work - ") + field("agreement.feeTable.sowName")) + (withChargeRow ? "" : para(field("agreement.feeTable.chargeDescription")))) +
              cell(withChargeRow ? "<w:p/>" : para(field("agreement.feeTable.sowAmount")) + para(field("agreement.feeTable.chargeAmount"))),
          ).replace("</w:tr></w:sdtContent>", "</w:tr>" + (withChargeRow ? row("agreement.feeTable.chargeRow", cell(para(field("agreement.feeTable.chargeDescription"))) + cell(para(field("agreement.feeTable.chargeAmount")))) : "") + "</w:sdtContent>") +
          "</w:tr>",
      );
  it("copies the template's own fee layout for each company and service, with a charge row for each charge", async () => {
    const bytes = await docx(layout(true));
    const result = await fillOakDoc(bytes, { values: {}, dates: {}, items: {}, agreement });
    const xml = await xmlOf(result.bytes);
    expect(xml).not.toContain("agreement.feeTable");
    expect(xml).not.toContain("{{");
    const text = await textOf(result.bytes);
    expect(text.indexOf("Kopi Lane Holdings Pte Ltd")).toBeLessThan(text.indexOf("Statement of Work - |Corporate secretarial"));
    expect(text).toContain("Corporate secretarial|S$2,200 per year");
    expect(text).toContain("Bookkeeping|S$500 per month");
    expect(text).toContain("Payroll|S$80 per month");
    expect(text).toContain("Harbour Row Pte Ltd");
    expect(xml.match(/Statement of Work - /g)?.length).toBe(3);
  });

  it("puts a service's single charge, named like the service, on the service's own line when the layout has no charge row", async () => {
    const result = await fillOakDoc(await docx(layout(false)), { values: {}, dates: {}, items: {}, agreement: { ...agreement, services: [agreement.services[0]!] } });
    const text = await textOf(result.bytes);
    expect(text).not.toContain("{{");
    // A company whose only charge is named like the service shows its amount on the service line; another lists each charge under it.
    expect(text).toContain("Statement of Work - |Corporate secretarial|S$2,200 per year|Harbour Row Pte Ltd");
    expect(text).toContain("Corporate secretarial|Registered address|S$300 per year|");
  });

  it("refuses a fee layout that does not hold exactly one service row", async () => {
    const bad = block("agreement.feeTable", "<w:tbl><w:tblPr/><w:tblGrid/>" + row("agreement.feeTable.company", "<w:tc><w:p/></w:tc>") + "</w:tbl>");
    await expect(fillOakDoc(await docx(bad), { values: {}, dates: {}, items: {}, agreement })).rejects.toThrow("exactly one service row");
  });

  it("lists the companies, with the template's own line when it has one", async () => {
    const plain = await textOf((await fillOakDoc(await docx(block("agreement.entityAppendix", para(run("Companies")))), { values: {}, dates: {}, items: {}, agreement })).bytes);
    expect(plain).toContain("1. Kopi Lane Holdings Pte Ltd (UEN: 201812345K)|2. Harbour Row Pte Ltd (UEN: 202011111A)");
    const own = block("agreement.entityAppendix", para(field("agreement.entityAppendix.name") + run(" (UEN ") + field("agreement.entityAppendix.uen") + run(")")));
    const text = await textOf((await fillOakDoc(await docx(own), { values: {}, dates: {}, items: {}, agreement })).bytes);
    expect(text).toContain("Kopi Lane Holdings Pte Ltd| (UEN |201812345K|)|Harbour Row Pte Ltd| (UEN |202011111A|)");
  });

  it("refuses a slot that shares its line with other text", async () => {
    const shared = '<w:p><w:r><w:t>Companies: </w:t></w:r><w:sdt><w:sdtPr><w:tag w:val="agreement.entityAppendix"/><w:id w:val="9"/></w:sdtPr><w:sdtContent><w:r><w:t>x</w:t></w:r></w:sdtContent></w:sdt></w:p>';
    await expect(fillOakDoc(await docx(shared), { values: {}, dates: {}, items: {}, agreement })).rejects.toThrow("shares its line with other text");
  });

  it("prints the agreement's companies in a repeating section", async () => {
    const section =
      '<w:sdt><w:sdtPr><w:tag w:val="repeat.agreementEntities"/><w:id w:val="20"/><w15:repeatingSection/></w:sdtPr><w:sdtContent><w:sdt><w:sdtPr><w:id w:val="21"/><w15:repeatingSectionItem/></w:sdtPr><w:sdtContent>' +
      para(field("agreementEntity.name") + field("agreementEntity.uen")) +
      "</w:sdtContent></w:sdt></w:sdtContent></w:sdt>";
    const items = { "repeat.agreementEntities": agreement.entities.map((entity) => ({ values: { "agreementEntity.name": entity.name, "agreementEntity.uen": entity.uen }, dates: {} })) };
    const text = await textOf((await fillOakDoc(await docx(section), { values: {}, dates: {}, items, agreement })).bytes);
    expect(text).toContain("Kopi Lane Holdings Pte Ltd|201812345K|Harbour Row Pte Ltd|202011111A");
  });
});
