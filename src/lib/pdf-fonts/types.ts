import type { PDFPage, Color, Degrees } from "pdf-lib";

// Characters no bundled font covers (printed as "?"); the caller turns this into a warning for staff.
export interface FontReport {
  unsupported: Set<string>;
}

export type RunFont = "helv" | "sans" | "tamil" | "sc" | "arabic" | "devanagari";

export interface TextRun {
  font: RunFont;
  text: string;
}

export interface DrawOptions {
  x: number;
  y: number;
  size: number;
  bold?: boolean;
  color: Color;
  rotate?: Degrees;
  // "auto" (default) takes the line's direction from its first letter; "ltr" keeps an English line left to right.
  baseDirection?: "auto" | "ltr";
}

export interface PdfFontSet {
  // Embeds the Noto fonts that the given texts need. Call once before measuring or drawing them.
  prepare(texts: string[]): Promise<void>;
  measure(text: string, size: number, bold?: boolean): number;
  draw(page: PDFPage, text: string, opts: DrawOptions): void;
}
