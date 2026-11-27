import type { PDFDocument, PDFFont, PDFPage } from "pdf-lib";

export const A4: [number, number] = [595, 842];
export const MARGIN = 48;

export interface Cursor {
  doc: PDFDocument;
  page: PDFPage;
  y: number;
  font: PDFFont;
  bold: PDFFont;
}
