import JSZip from "jszip";
import { escapeHtml } from "@/lib/templates/escape-html";
import { XLSX_ROOT_RELS, XLSX_STYLES } from "./xlsx-parts";
import { xlsxColumnLetter } from "./xlsx-column-letter";
import { xlsxSheetName } from "./xlsx-sheet-name";
import { xlsxSheetXml } from "./xlsx-sheet-xml";
import type { XlsxSheet } from "./xlsx-types";

// A .xlsx file (an Office Open XML zip) with the given sheets, written by hand so no spreadsheet package is needed. At least one sheet.
// Every sheet with an autofilter gets a hidden _FilterDatabase name so Excel keeps the filter.
export async function buildXlsx(sheets: readonly XlsxSheet[]): Promise<Uint8Array> {
  if (sheets.length === 0) throw new Error("A workbook needs at least one sheet.");
  const used = new Set<string>();
  const names = sheets.map((sheet) => {
    const name = xlsxSheetName(sheet.name, used);
    used.add(name);
    return name;
  });
  const sheetPath = (index: number): string => "xl/worksheets/sheet" + (index + 1) + ".xml";
  const contentTypes = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${sheets
    .map((_, index) => `<Override PartName="/${sheetPath(index)}" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`)
    .join("")}</Types>`;
  const sheetEntries = names.map((name, index) => `<sheet name="${escapeHtml(name)}" sheetId="${index + 1}" r:id="rId${index + 1}"/>`).join("");
  const filterNames = sheets.flatMap((sheet, index) => {
    const columns = sheet.header.length;
    if (!sheet.filter || columns === 0) return [];
    const quoted = names[index]!.replace(/'/g, "''");
    const ref = "'" + quoted + "'!$A$1:$" + xlsxColumnLetter(columns - 1) + "$" + (sheet.rows.length + 1);
    return [`<definedName name="_xlnm._FilterDatabase" localSheetId="${index}" hidden="1">${escapeHtml(ref)}</definedName>`];
  });
  const definedNames = filterNames.length > 0 ? `<definedNames>${filterNames.join("")}</definedNames>` : "";
  const workbook = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>${sheetEntries}</sheets>${definedNames}</workbook>`;
  const workbookRels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${sheets
    .map((_, index) => `<Relationship Id="rId${index + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${index + 1}.xml"/>`)
    .join("")}<Relationship Id="rId${sheets.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`;
  const zip = new JSZip();
  zip.file("[Content_Types].xml", contentTypes);
  zip.file("_rels/.rels", XLSX_ROOT_RELS);
  zip.file("xl/workbook.xml", workbook);
  zip.file("xl/_rels/workbook.xml.rels", workbookRels);
  zip.file("xl/styles.xml", XLSX_STYLES);
  sheets.forEach((sheet, index) => zip.file(sheetPath(index), xlsxSheetXml(sheet)));
  return zip.generateAsync({ type: "uint8array", compression: "DEFLATE" });
}
