// The sizes stored text may have: points from 8 to 36 with halves (document-fonts.ts), and whole points and pixels of any size, which documents and
// letterheads from before there was a list hold and keep.
export const FONT_SIZE_CSS = /^(?:\d{1,2}(?:px|pt)|(?:[89]|[12]\d|3[0-5])\.5pt)$/;

// The sizes that printed before there was a list.
export const BEFORE_SIZE_CSS = /^\d{1,2}(?:px|pt)$/;

// A stored size as CSS, or null when text cannot have it.
export function fontSizeCss(value: unknown): string | null {
  return typeof value === "string" && FONT_SIZE_CSS.test(value) ? value : null;
}
