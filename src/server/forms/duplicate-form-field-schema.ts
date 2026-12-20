import { z } from "zod";

const idField = z.string().trim().min(1).max(64);

export const duplicateFormFieldSchema = z.object({ formId: idField, fieldId: idField });
