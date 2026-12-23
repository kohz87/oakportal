import type { DocumentSeal } from "@/lib/seal/document-seal";
import { sealPart } from "./seal-part";

// What every document has beside its text.
export function sealAbout({ title, version, useLetterhead }: { title: string; version: number | null; useLetterhead: boolean }): DocumentSeal {
  return { ...sealPart("name", "its name", title), ...sealPart("template", "the version of its template", version), ...sealPart("letterhead", "the letterhead", useLetterhead) };
}
