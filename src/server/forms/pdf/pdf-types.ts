// The plain data the response PDF is drawn from. Every string here is raw; the renderers escape it.
export interface PdfField {
  label: string;
  /** The answer as text (line breaks kept). Empty when nothing was answered. */
  text: string;
  /** Column width of the question on the form (25, 33, 50, 66, 75 or 100). */
  width: number;
  breakBefore: boolean;
  /** A stored drawn signature as a data URL (PNG or JPEG only), or null. */
  signatureSrc: string | null;
  /** Download names of the files of this question. */
  files: string[];
  /** A small line under the answer (the question was edited since). */
  note?: string;
}

export interface PdfInfoBlock {
  kind: "heading" | "text" | "faq";
  level: 1 | 2 | 3;
  title: string;
  /** Sanitised HTML from the block's text (empty when none). */
  html: string;
  faq: { question: string; answerHtml: string }[];
  width: number;
  breakBefore: boolean;
}

export interface PdfRepeat {
  title: string;
  hint: string | null;
  entries: { title: string; fields: PdfField[] }[];
}

export type ResponsePdfItem = { kind: "field"; field: PdfField } | { kind: "info"; block: PdfInfoBlock } | { kind: "repeat"; repeat: PdfRepeat };
