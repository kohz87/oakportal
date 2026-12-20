// Characters a spreadsheet cell cannot hold: control characters other than tab, line feed and carriage return, the two non-characters, and lone
// surrogates. Tab, line feed and carriage return stay. The result is cut at Excel's 32,767-character limit. Nothing is escaped here.
const CONTROL = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g;
const LONE_HIGH = /[\uD800-\uDBFF](?![\uDC00-\uDFFF])/g;
const LONE_LOW = /(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/g;
const MAX_CELL_CHARACTERS = 32767;

export function xlsxCleanText(value: string): string {
  let text = value.replace(CONTROL, "").replace(LONE_HIGH, "").replace(LONE_LOW, "");
  if (text.length > MAX_CELL_CHARACTERS) {
    text = text.slice(0, MAX_CELL_CHARACTERS).replace(/[\uD800-\uDBFF]$/, "");
  }
  return text;
}
