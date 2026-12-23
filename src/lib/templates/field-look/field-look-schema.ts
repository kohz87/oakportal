import { isFieldDatePattern } from "./is-field-date-pattern";
import { z } from "zod";
import { FIELD_CASES } from "./field-look-types";

// What the mark of a field may hold when it is saved: a date pattern, keys of the list and nothing else.
export const fieldLookSchema = z.strictObject({
  date: z.string().refine(isFieldDatePattern).nullable(),
  letterCase: z.enum(FIELD_CASES).nullable(),
  paragraphs: z.boolean(),
});
