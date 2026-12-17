// Wraps one line of certificate text and returns the rows.
import type { PdfFontSet } from "@/lib/pdf-fonts";
import { directionMark } from "./direction-mark";
import { CONTENT_WIDTH } from "./certificate-cursor";
import { sanitizePdfText } from "./sanitize-pdf-text";

// Wraps between words to the given width (the page width by default); a continuation row starts where the first one does. A
// single word wider than the row, such as a long hash, is cut only as a last resort.
export function wrapLine(fonts: PdfFontSet, text: string, size: number, bold?: boolean, width = CONTENT_WIDTH): string[] {
  const clean = sanitizePdfText(text);
  const indent = /^ */.exec(clean)?.[0] ?? "";
  const fits = (s: string) => fonts.measure(s, size, bold) <= width;
  const rows: string[] = [];
  let row = indent;
  for (let word of clean.trim().split(" ")) {
    const joined = row.trim() ? row + " " + word : row + word;
    if (fits(joined)) {
      row = joined;
      continue;
    }
    if (row.trim()) rows.push(row);
    row = indent;
    while (!fits(row + word)) {
      let n = word.length - 1;
      while (n > 1 && !fits(row + word.slice(0, n))) n--;
      rows.push(row + word.slice(0, n));
      word = word.slice(n);
      row = indent;
    }
    row += word;
  }
  rows.push(row);

  // A user's value is isolated (U+2068 to U+2069) and may wrap. Each row closes it and the next reopens it with the value's
  // own direction (U+200F or U+200E), or a right-to-left value would be laid out as English from its second row on.
  const marks = clean.split("\u2068").slice(1).map((part) => directionMark(part.split("\u2069")[0]));
  let next = 0;
  let open: string | null = null;
  return rows.map((r) => {
    const lead = /^ */.exec(r)?.[0] ?? "";
    const reopened = open === null ? r : lead + "\u2068" + open + r.slice(lead.length);
    for (const ch of r) {
      if (ch === "\u2068") open = marks[next++];
      else if (ch === "\u2069") open = null;
    }
    return open === null ? reopened : reopened + "\u2069";
  });
}
