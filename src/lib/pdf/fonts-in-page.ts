import { DOCUMENT_FONTS, FONT_KEYS, type FontKey } from "@/lib/templates/letter/document-fonts";
import { pageFontOf } from "@/lib/templates/page-font-of";

// The fonts a printable page asks for: its own, and those of words set in another. Only styles count, not text that talks about a font.
export function fontsInPage(html: string): FontKey[] {
  const page = pageFontOf(html);
  const own = page === "gelasio" ? "georgia" : page === "georgia" ? null : page.font;
  return FONT_KEYS.filter((key) => key === own || new RegExp('<[a-z][^<>]* style="[^"<>]*font-family:' + DOCUMENT_FONTS[key].family + ",").test(html));
}
