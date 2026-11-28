import type { PDFDocument, PDFPage } from "pdf-lib";
import type { PdfFontSet } from "@/lib/pdf-fonts";

export const A4: [number, number] = [595, 842];
export const MARGIN = 48;

export interface Cursor {
  doc: PDFDocument;
  page: PDFPage;
  y: number;
  fonts: PdfFontSet;
}
