import type { PDFDocument, PDFPage } from "pdf-lib";
import type { PdfFontSet } from "@/lib/pdf-fonts";
import type { RowCell } from "./row-height";

export const A4: [number, number] = [595, 842];
export const MARGIN = 48;
export const CONTENT_WIDTH = A4[0] - 2 * MARGIN;

export interface Cursor {
  doc: PDFDocument;
  page: PDFPage;
  y: number;
  fonts: PdfFontSet;
  // The section heading, and the label of a block that had to break, restated at the top of the next page.
  section?: string;
  item?: string;
  // The column titles of the table being written, restated under the headings of a new page.
  header?: RowCell[];
}
