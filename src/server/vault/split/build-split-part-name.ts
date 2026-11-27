import { formatPageRange } from "./format-page-range";
import type { PageRange } from "./split-types";

// "Invoice.pdf" and pages 1-2 give "Invoice (pages 1-2).pdf".
export function buildSplitPartName(fileName: string, range: PageRange): string {
  const base = fileName.replace(/\.pdf$/i, "").slice(0, 200);
  return base + " (" + (range.from === range.to ? "page " : "pages ") + formatPageRange(range) + ").pdf";
}
