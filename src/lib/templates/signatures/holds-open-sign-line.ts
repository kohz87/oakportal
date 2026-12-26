import { countTypedLines } from "./count-typed-lines";

// A line of a signature block as a document prints it, with its mark (render-signature.ts).
const MARKED = /<span data-sign="[^"]*"[^>]*>[\s\S]*?<\/span>/g;
// The frame of a printed signature block (block-style.ts), which stays when its marks are gone. A paragraph kept on one page has the same style, but is no div.
const FRAME = /<div\b[^>]*break-inside:\s*avoid/;

// Whether printed text has a line to sign or write on that no signature field will be put on by itself: one typed ("____"), or a signature block that was kept as plain text.
export function holdsOpenSignLine(html: string): boolean {
  return FRAME.test(html) || countTypedLines(html.replace(MARKED, "")) > 0;
}
