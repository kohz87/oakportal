// pdf-lib's standard fonts only encode WinAnsi characters. Anything else is replaced so stamping never throws.
export function sanitizePdfText(value: string): string {
  return value.replace(/[^\x20-\x7E\xA0-\xFF]/g, "?");
}
