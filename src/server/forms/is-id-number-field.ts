import type { FormFieldType } from "@/generated/prisma/enums";
import { readFieldMapping } from "./read-field-mapping";

// Words in a label or key that mark a short text answer as an ID number.
// "Identification Number", "ID No.", "IC No" and "UIN" count; "id" and "identification" alone do not.
const ID_WORDS = /\b(nric|fin|passport|uin|ic|(?:id|ic|identity|identification)\s*(?:number|no|num))\b/i;

// True when a field holds an ID number. Mapping to contact.idNumber is decisive; otherwise a short text field whose
// label or key names an ID is treated as one, so an unmapped ID field is still encrypted and never stored in clear.
export function isIdNumberField(field: { type: FormFieldType; key: string; label: string | null; options: unknown }): boolean {
  if (readFieldMapping(field) === "contact.idNumber") return true;
  if (field.type !== "SHORT_TEXT") return false;
  return ID_WORDS.test(field.label ?? "") || ID_WORDS.test(field.key.replace(/[_-]+/g, " "));
}
