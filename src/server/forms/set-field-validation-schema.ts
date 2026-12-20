import { z } from "zod";

const idField = z.string().trim().min(1).max(64);

// The only stored validation key this service may change. Any other key is refused, so rules owned by the rules part cannot be
// edited through it.
export const setFieldValidationSchema = z.object({
  formId: idField,
  fieldId: idField,
  patch: z.object({ uploadFileNameTemplate: z.string().max(240).nullable().optional() }).strict(),
});
