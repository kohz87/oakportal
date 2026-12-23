import type { Mark } from "@tiptap/pm/model";
import { fieldLookOf } from "@/lib/templates/field-look/field-look-of";
import type { FieldLook } from "@/lib/templates/field-look/field-look-types";
import type { TiptapMark } from "@/lib/templates/tiptap-types";

// How a field of the editor prints, from its marks; null when it prints as it is typed.
export function nodeFieldLook(marks: readonly Mark[]): FieldLook | null {
  return fieldLookOf(marks.map((mark) => mark.toJSON() as TiptapMark));
}
