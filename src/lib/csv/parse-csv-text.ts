// Splits CSV text into rows of cells (RFC 4180). Commas separate cells; a cell in double quotes may hold commas, line breaks
// and doubled quotes (""). Rows end at CRLF or LF. A leading byte-order mark and blank lines are dropped. Cells are not
// trimmed. An unclosed quote takes the rest of the text as its cell rather than failing.
export function parseCsvText(text: string): string[][] {
  const source = text.charCodeAt(0) === 0xfeff ? text.slice(1) : text;
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  let inQuotes = false;
  const endRow = (): void => {
    if (row.length > 0 || cell !== "" || quoted) {
      row.push(cell);
      rows.push(row);
    }
    row = [];
    cell = "";
    quoted = false;
  };
  for (let i = 0; i < source.length; i++) {
    const ch = source[i];
    if (inQuotes) {
      if (ch === '"') {
        if (source[i + 1] === '"') {
          cell += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        cell += ch;
      }
    } else if (ch === '"' && cell === "") {
      inQuotes = true;
      quoted = true;
    } else if (ch === ",") {
      row.push(cell);
      cell = "";
    } else if (ch === "\r" && source[i + 1] === "\n") {
      endRow();
      i++;
    } else if (ch === "\n" || ch === "\r") {
      endRow();
    } else {
      cell += ch;
    }
  }
  endRow();
  return rows;
}
