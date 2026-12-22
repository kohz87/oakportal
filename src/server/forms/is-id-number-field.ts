import type { FormFieldType } from "@/generated/prisma/enums";
import { ID_WORDS } from "./id-words";
import { readFieldMapping } from "./read-field-mapping";


// True when a field holds an ID number. Mapping to contact.idNumber is decisive; otherwise a short text field whose
// label or key names an ID is treated as one, so an unmapped ID field is still encrypted and never stored in clear.
export function isIdNumberField(field: { type: FormFieldType; key: string; label: string | null; options: unknown }): boolean {
  if (readFieldMapping(field) === "contact.idNumber") return true;
  if (field.type !== "SHORT_TEXT") return false;
  return ID_WORDS.test(field.label ?? "") || ID_WORDS.test(field.key.replace(/[_-]+/g, " "));
}
