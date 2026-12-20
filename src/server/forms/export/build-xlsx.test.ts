import JSZip from "jszip";
import { describe, expect, it } from "vitest";
import { buildXlsx } from "./build-xlsx";
import { xlsxCellXml } from "./xlsx-cell-xml";
import { xlsxCleanText } from "./xlsx-clean-text";
import { xlsxSheetName } from "./xlsx-sheet-name";

const read = async (bytes: Uint8Array) => JSZip.loadAsync(bytes);

describe("buildXlsx", () => {
  it("writes a zip with every required part, a content type for each sheet and the sheet names", async () => {
    const bytes = await buildXlsx([
      { name: "Responses", header: ["Reference", "Status"], rows: [["A1B2C3D4", "New"]], filter: true },
      { name: "Export details", header: ["Property", "Value"], rows: [["Form title", "ZZ form"]], filter: false },
    ]);
    const zip = await read(bytes);
    for (const part of ["[Content_Types].xml", "_rels/.rels", "xl/workbook.xml", "xl/_rels/workbook.xml.rels", "xl/styles.xml", "xl/worksheets/sheet1.xml", "xl/worksheets/sheet2.xml"]) {
      expect(zip.file(part), part).not.toBeNull();
    }
    const types = await zip.file("[Content_Types].xml")!.async("string");
    expect(types).toContain('PartName="/xl/worksheets/sheet1.xml"');
    expect(types).toContain('PartName="/xl/worksheets/sheet2.xml"');
    const workbook = await zip.file("xl/workbook.xml")!.async("string");
    expect(workbook).toContain('<sheet name="Responses" sheetId="1" r:id="rId1"/>');
    expect(workbook).toContain('<sheet name="Export details" sheetId="2" r:id="rId2"/>');
    // Only the sheet with an autofilter has the hidden filter name, and its range covers the header and the rows.
    expect(workbook).toContain('<definedName name="_xlnm._FilterDatabase" localSheetId="0" hidden="1">&#39;Responses&#39;!$A$1:$B$2</definedName>');
    expect(workbook).not.toContain('localSheetId="1"');
  });

  it("freezes the header row and filters the used range", async () => {
    const zip = await read(await buildXlsx([{ name: "Responses", header: ["A", "B", "C"], rows: [["1", "2", "3"], ["4", "5", "6"]], filter: true }]));
    const sheet = await zip.file("xl/worksheets/sheet1.xml")!.async("string");
    expect(sheet).toContain('<pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/>');
    expect(sheet).toContain('<autoFilter ref="A1:C3"/>');
    expect(sheet).toContain('<c r="A1" t="inlineStr" s="1"><is><t xml:space="preserve">A</t></is></c>');
    expect(sheet).toContain('<c r="C3" t="inlineStr" s="2">');
  });

  it("keeps text that looks like a formula as text, and escapes markup and control characters", async () => {
    const zip = await read(await buildXlsx([{ name: "Responses", header: ["Answer"], rows: [["=1+1"], ["<b>&\"</b>"], ["a\u0001b\u0000c"]], filter: true }]));
    const sheet = await zip.file("xl/worksheets/sheet1.xml")!.async("string");
    expect(sheet).toContain("<is><t xml:space=\"preserve\">=1+1</t></is>");
    expect(sheet).not.toContain("<f>");
    expect(sheet).toContain("&lt;b&gt;&amp;&quot;&lt;/b&gt;");
    expect(sheet).toContain(">abc<");
    expect(sheet).not.toContain("\u0001");
  });

  it("handles a 40-column sheet with column letters past Z", async () => {
    const header = Array.from({ length: 40 }, (_unused, n) => "Q" + n);
    const zip = await read(await buildXlsx([{ name: "Wide", header, rows: [header.map((_unused, n) => "v" + n)], filter: true }]));
    const sheet = await zip.file("xl/worksheets/sheet1.xml")!.async("string");
    expect(sheet).toContain('<autoFilter ref="A1:AN2"/>');
    expect(sheet).toContain('r="AN2"');
  });

  it("refuses a workbook with no sheet", async () => {
    await expect(buildXlsx([])).rejects.toThrow();
  });

  it("makes sheet names valid and unique", async () => {
    const zip = await read(
      await buildXlsx([
        { name: "Data:[1]/2", header: ["A"], rows: [], filter: true },
        { name: "data12", header: ["A"], rows: [], filter: true },
      ]),
    );
    const workbook = await zip.file("xl/workbook.xml")!.async("string");
    expect(workbook).toContain('name="Data12"');
    expect(workbook).toContain('name="data12 2"');
  });
});

describe("xlsx text helpers", () => {
  it("cuts a cell at Excel's limit", () => {
    expect(xlsxCleanText("x".repeat(40_000))).toHaveLength(32_767);
  });

  it("drops lone surrogates and keeps tab, line feed and carriage return", () => {
    expect(xlsxCleanText("a\uD800b\tc\nd\r")).toBe("ab\tc\nd\r");
  });

  it("writes no cell for empty text", () => {
    expect(xlsxCellXml(0, 1, "", 2)).toBe("");
  });

  it("limits a sheet name to 31 characters and falls back to Sheet", () => {
    expect(xlsxSheetName("x".repeat(40), new Set())).toHaveLength(31);
    expect(xlsxSheetName("[]:*?", new Set())).toBe("Sheet");
  });
});
