import { z } from "zod";
import { FIELD_DATE_PATTERNS } from "./date-patterns";
import { FIELD_CASES } from "./field-look-types";

// What the mark of a field may hold when it is saved: keys of the lists and nothing else.
export const fieldLookSchema = z.strictObject({
  date: z.enum(FIELD_DATE_PATTERNS).nullable(),
  letterCase: z.enum(FIELD_CASES).nullable(),
  paragraphs: z.boolean(),
});
