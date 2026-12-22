import type { FormField } from "@/generated/prisma/client";
import { isIdNumberField } from "./is-id-number-field";

// Field types that never name a person: a file, a drawn signature, a text or HTML block, a page break and a hidden value.
export const NEVER_NAMES = new Set<string>(["FILE_UPLOAD", "SIGNATURE", "PARAGRAPH", "HTML", "PAGE_BREAK", "HIDDEN"]);

// True when the answer to a question may name the respondent. An ID number never does (it is private and masked), nor does a file,
// a signature, a text block or a hidden value, nor a question inside a repeating section (one of many entries, not one person).
export function canNameRespondent(field: Pick<FormField, "type" | "key" | "label" | "options">, inSection: boolean): boolean {
  if (inSection || NEVER_NAMES.has(field.type)) return false;
  return !isIdNumberField(field);
}
