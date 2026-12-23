// The fonts a document can be set in, by the key that is stored. label: the font as Word names it, and as the screens and the Word file do.
// family: the free font with the same widths that is bundled for the PDF and the editors (assets/fonts, <files>-Regular.ttf and so on).
// stack: the same as a CSS list, the only font lists the HTML cleaner lets through; it holds no quotes, so it fits any style attribute.
// line: how high one line is at single spacing in Word, as a multiple of the size.
export const DOCUMENT_FONTS = {
  arial: { label: "Arial", family: "Liberation Sans", files: "LiberationSans", stack: "Liberation Sans,Arial,sans-serif", line: 1.15 },
  times: { label: "Times New Roman", family: "Liberation Serif", files: "LiberationSerif", stack: "Liberation Serif,Times New Roman,serif", line: 1.15 },
  calibri: { label: "Calibri", family: "Carlito", files: "Carlito", stack: "Carlito,Calibri,Liberation Sans,Arial,sans-serif", line: 1.22 },
  cambria: { label: "Cambria", family: "Caladea", files: "Caladea", stack: "Caladea,Cambria,Liberation Serif,Times New Roman,serif", line: 1.17 },
  georgia: { label: "Georgia", family: "Gelasio", files: "Gelasio", stack: "Gelasio,Georgia,Times New Roman,serif", line: 1.14 },
} as const;

export type FontKey = keyof typeof DOCUMENT_FONTS;
export const FONT_KEYS = Object.keys(DOCUMENT_FONTS) as [FontKey, ...FontKey[]];

// Sizes in points: halves are allowed between the two ends, and the list is what a person picks from.
export const MIN_SIZE_PT = 8;
export const MAX_SIZE_PT = 36;
export const SIZE_LIST = [8, 9, 10, 10.5, 11, 12, 14, 16, 18, 20, 22, 24, 28, 32, 36] as const;
