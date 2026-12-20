import { xlsxCellXml } from "./xlsx-cell-xml";
import { xlsxCleanText } from "./xlsx-clean-text";
import { xlsxColumnLetter } from "./xlsx-column-letter";
import type { XlsxSheet } from "./xlsx-types";

// One worksheet part: the header row frozen (ySplit 1), columns sized from their widths or their longest text (12 to 60 characters), body cells
// wrapped, and an autofilter over the used range when asked. Without columns there is no autofilter.
export function xlsxSheetXml(sheet: XlsxSheet): string {
  const allRows: readonly (readonly string[])[] = [sheet.header, ...sheet.rows];
  const columnCount = allRows.reduce((max, row) => Math.max(max, row.length), 0);
  const lastRow = sheet.rows.length + 1;
  const cols: string[] = [];
  for (let column = 0; column < columnCount; column++) {
    const longest = allRows.reduce((max, row) => Math.max(max, xlsxCleanText(row[column] ?? "").length), 0);
    const wanted = sheet.widths?.[column] ?? longest + 2;
    const width = Math.min(60, Math.max(12, wanted));
    cols.push(`<col min="${column + 1}" max="${column + 1}" width="${width}" customWidth="1"/>`);
  }
  const rowXml = (cells: readonly string[], rowNumber: number, style: 1 | 2): string =>
    `<row r="${rowNumber}">${cells.map((text, column) => xlsxCellXml(column, rowNumber, text, style)).join("")}</row>`;
  const headerRow = rowXml(sheet.header, 1, 1);
  const bodyRows = sheet.rows.map((row, index) => rowXml(row, index + 2, 2)).join("");
  const autoFilter = sheet.filter && columnCount > 0 ? `<autoFilter ref="A1:${xlsxColumnLetter(columnCount - 1)}${lastRow}"/>` : "";
  const columnsXml = cols.length > 0 ? `<cols>${cols.join("")}</cols>` : "";
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/><selection pane="bottomLeft" activeCell="A2" sqref="A2"/></sheetView></sheetViews><sheetFormatPr defaultRowHeight="15"/>${columnsXml}<sheetData>${headerRow}${bodyRows}</sheetData>${autoFilter}</worksheet>`;
}
