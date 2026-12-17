import type { PdfFontSet } from "@/lib/pdf-fonts";

// Shortens text to one line of the given width, ending in "…". `cut` adds the "…" also to text that fits, for when more
// followed it. Whole characters only, so an accented letter or an Indic cluster is never split.
export function fitLine(fonts: PdfFontSet, text: string, size: number, width: number, cut = false): string {
  if (!cut && fonts.measure(text, size) <= width) return text;
  const parts = [...new Intl.Segmenter().segment(text)].map((part) => part.segment);
  const line = () => parts.join("").trimEnd() + "…";
  while (parts.length > 1 && fonts.measure(line(), size) > width) parts.pop();
  return line();
}
