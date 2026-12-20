import { z } from "zod";

export const duplicateFormSchema = z.object({ formId: z.string().trim().min(1).max(64) });
