import type { DocumentSeal } from "@/lib/seal/document-seal";
import { sealPart } from "./seal-part";

// What every document has beside its text. letterhead: the mark of the one it is printed with (letterheadMark), null when that is not known; a Word file has none (undefined).
export function sealAbout({ title, version, letterhead }: { title: string; version: number | null; letterhead: string | null | undefined }): DocumentSeal {
  return { ...sealPart("name", "its name", title), ...sealPart("template", "the version of its template", version), ...(letterhead === undefined ? {} : sealPart("letterhead", "the letterhead", letterhead)) };
}
