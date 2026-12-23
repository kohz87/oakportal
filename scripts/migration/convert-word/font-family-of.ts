import { DOCUMENT_FONTS, FONT_KEYS } from "../../../src/lib/templates/letter/document-fonts";

// The font of the list a PDF's font name stands for ("BAAAAA+LiberationSans-Bold" is arial), under its own name or that of the free font with the same widths; the bare name for any other.
export function fontFamilyOf(name: string): string {
  const bare = (text: string) => text.toLowerCase().replace(/[^a-z]/g, "");
  const own = bare(name.replace(/^[A-Z]{6}\+/, "").replace(/-?(?:Bold|Italic|Oblique|Regular|Roman$|PSMT|PS|MT)/g, ""));
  const key = FONT_KEYS.find((one) => [DOCUMENT_FONTS[one].label, DOCUMENT_FONTS[one].family].some((known) => own === bare(known) || (own !== "" && bare(known) === own + "roman")));
  return key ?? own;
}
