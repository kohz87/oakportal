import { PageSizes, type PDFDocument, type PDFPage } from "pdf-lib";
import type { PdfFontSet } from "@/lib/pdf-fonts";
import type { RowCell } from "./row-height";

export const A4: [number, number] = [...PageSizes.A4];
export const MARGIN = 48;
export const CONTENT_WIDTH = A4[0] - 2 * MARGIN;
// Space above every section heading, and between two signer cards.
export const SECTION_GAP = 20;
export const CARD_GAP = 10;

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
