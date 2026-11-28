// Control characters (tabs, line breaks) have no glyph: they become spaces. Characters outside Latin-1 are no longer
// replaced here: src/lib/pdf-fonts picks a Noto font per run of text and only an uncovered character becomes "?".
export function sanitizePdfText(value: string): string {
  return value.replace(/[\x00-\x1F\x7F]/g, " ");
}
