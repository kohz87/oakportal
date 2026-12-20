import { countNoun } from "@/lib/labels/count-noun";

// Streaming CSV reader (RFC 4180) for the ACRA datasets. Yields one object per data row, keyed by the header row.
// Quoted fields may hold commas, line breaks and "" escapes. CRLF and LF both end a row, and a byte order mark is dropped.
// Blank lines are skipped. A row with fewer fields than the header gets '' for the missing ones; a row with more is an error,
// since it means an unquoted comma shifted the columns. The state carries across chunks, so any chunk split gives the same rows.
// When the consumer stops early or throws, the source stream is cancelled, so the download is not left open.
export async function* parseCsvStream(stream: ReadableStream<Uint8Array>): AsyncGenerator<Record<string, string>> {
  const reader = stream.getReader();
  const decoder = new TextDecoder("utf-8");
  let headers: string[] | null = null;
  let fields: string[] = [];
  let field = "";
  let fieldQuoted = false;
  let recordHasData = false;
  let inQuotes = false;
  let pendingQuote = false; // inside quotes and the last character was a quote: the next one decides
  let afterCR = false; // the last character outside quotes was a carriage return

  // Ends the current row. Returns the object for a data row, or null for the header row and blank lines.
  const finishRow = (): Record<string, string> | null => {
    const finished = recordHasData;
    fields.push(field);
    const row = fields;
    fields = [];
    field = "";
    fieldQuoted = false;
    recordHasData = false;
    if (!finished) return null;
    if (headers === null) {
      headers = row.map((name) => name.trim());
      return null;
    }
    if (row.length > headers.length) {
      throw new Error("CSV row has " + countNoun(row.length, "field") + ", but the header has " + countNoun(headers.length, "field") + ".");
    }
    const record: Record<string, string> = {};
    headers.forEach((name, index) => {
      record[name] = row[index] ?? "";
    });
    return record;
  };

  try {
    for (;;) {
      const { done, value } = await reader.read();
      const text = decoder.decode(value, { stream: !done });
      for (let index = 0; index < text.length; index += 1) {
        const char = text[index]!;
        if (inQuotes) {
          if (pendingQuote) {
            pendingQuote = false;
            if (char === '"') {
              field += '"';
              continue;
            }
            inQuotes = false;
          } else {
            if (char === '"') pendingQuote = true;
            else field += char;
            continue;
          }
        }
        if (afterCR) {
          afterCR = false;
          if (char === "\n") continue;
        }
        if (char === '"' && field === "" && !fieldQuoted) {
          inQuotes = true;
          fieldQuoted = true;
          recordHasData = true;
        } else if (char === ",") {
          recordHasData = true;
          fields.push(field);
          field = "";
          fieldQuoted = false;
        } else if (char === "\r" || char === "\n") {
          afterCR = char === "\r";
          const row = finishRow();
          if (row) yield row;
        } else {
          recordHasData = true;
          field += char;
        }
      }
      if (done) break;
    }

    if (inQuotes && !pendingQuote) throw new Error("CSV ends inside a quoted field");
    inQuotes = false;
    if (recordHasData) {
      const row = finishRow();
      if (row) yield row;
    }
  } finally {
    await reader.cancel().catch(() => undefined);
  }
}
