import { DOCUMENT_FONTS } from "./document-fonts";
import { fontKeyOf } from "./font-key-of";

// A style attribute with each font written as the list of our own that it means (a browser puts quotes and spaces in), or left out when it is
// none of ours. A style that names no font comes back as it is.
export function cleanFontFamily(style: string): string {
  if (!/font-family/i.test(style)) return style;
  return style
    .split(";")
    .flatMap((part) => {
      const found = /^\s*font-family\s*:(.*)$/is.exec(part);
      if (!found) return [part];
      const key = fontKeyOf(found[1]!);
      return key ? ["font-family:" + DOCUMENT_FONTS[key].stack] : [];
    })
    .join(";");
}
