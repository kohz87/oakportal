import { z } from "zod";

// Input for the builder's repeating section actions. The service checks the rules that need the form (the most not below the fewest,
// a total question that is in the section); the schema checks the shape and the plain bounds.
const text = (max: number, message?: string) => z.string().trim().max(max, message);

export const addRepeatSectionSchema = z.object({ formId: z.string().trim().min(1).max(64) });

export const saveRepeatSectionSchema = z.object({
  formId: z.string().trim().min(1).max(64),
  fieldId: z.string().trim().min(1).max(64),
  // As in saveFormFieldSchema.
  seenVersion: z.string().max(64).optional(),
  title: z.string().trim().min(1, "Give the section a title.").max(200, "Keep the title under 200 characters."),
  addLabel: text(80),
  itemLabel: text(80),
  minItems: z.number().int().min(1).max(50),
  maxItems: z.number().int().min(1).max(50).nullable(),
  totalFieldKey: text(100),
  totalLabel: text(80),
  totalSuffix: text(10, "Keep the unit to 10 characters."),
  totalTarget: z.number().finite().positive("Enter a number above 0, or leave it blank.").nullable(),
});

export const removeRepeatSectionSchema = z.object({
  formId: z.string().trim().min(1).max(64),
  fieldId: z.string().trim().min(1).max(64),
});
