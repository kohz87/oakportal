import type { TiptapMark } from "@/lib/templates/tiptap-types";
import { fieldLookSchema } from "./field-look-schema";
import { FIELD_LOOK, type FieldLook } from "./field-look-types";

// How a field with these marks prints, or null: as it is typed or recorded. A look that is not of the lists counts as none.
export function fieldLookOf(marks: readonly TiptapMark[] | undefined): FieldLook | null {
  const mark = marks?.find((one) => one.type === FIELD_LOOK);
  return mark ? (fieldLookSchema.safeParse(mark.attrs).data ?? null) : null;
}
