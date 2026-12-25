import { z } from "zod";
import type { TiptapMark } from "@/lib/templates/tiptap-types";
import { FIELD_CASES, FIELD_LOOK, type FieldLook } from "./field-look-types";
import { isFieldDatePattern } from "./is-field-date-pattern";

// A part that is left out, or is not of the lists, asks for nothing and takes no other part with it: the editor fills in what a stored mark leaves out, so a mark that was
// dropped whole printed another date than the page showed. What may be saved is stricter (field-look-schema.ts).
const STORED = z.object({
  date: z.string().refine(isFieldDatePattern).nullable().catch(null),
  letterCase: z.enum(FIELD_CASES).nullable().catch(null),
  paragraphs: z.boolean().catch(false),
});

// How a field with these marks prints, or null: as it is typed or recorded.
export function fieldLookOf(marks: readonly TiptapMark[] | undefined): FieldLook | null {
  const mark = marks?.find((one) => one.type === FIELD_LOOK);
  const look = mark ? (STORED.safeParse(mark.attrs).data ?? null) : null;
  return look && (look.date || look.letterCase || look.paragraphs) ? look : null;
}
