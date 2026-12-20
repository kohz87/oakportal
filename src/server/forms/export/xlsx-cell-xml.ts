import { xlsxCleanText } from "./xlsx-clean-text";
import { xlsxColumnLetter } from "./xlsx-column-letter";

// One cell as an inline string, so text that starts with "=" stays text. column is 0-based, row is the 1-based sheet row. Empty text gives
// no cell at all. Style 0 is plain, 1 the header, 2 the wrapped body.
export function xlsxCellXml(column: number, row: number, text: string, style: 0 | 1 | 2): string {
  const clean = xlsxCleanText(text);
  if (clean === "") return "";
  const escaped = clean.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  return `<c r="${xlsxColumnLetter(column)}${row}" t="inlineStr" s="${style}"><is><t xml:space="preserve">${escaped}</t></is></c>`;
}
