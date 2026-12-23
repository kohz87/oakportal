import { DOCUMENT_FONTS, type FontKey } from "./document-fonts";

// Whether a stored value is the key of a font of the list.
export function isFontKey(value: unknown): value is FontKey {
  return typeof value === "string" && Object.hasOwn(DOCUMENT_FONTS, value);
}
