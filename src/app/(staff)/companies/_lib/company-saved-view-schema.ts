import { z } from "zod";
import { COMPANY_STAGES } from "@/server/companies/schemas";

export const companySavedViewSchema = z.object({
  name: z.string().trim().min(1).max(40),
  q: z.string().max(100),
  stage: z.enum(COMPANY_STAGES).nullable(),
  mine: z.boolean(),
});
export type CompanySavedView = z.infer<typeof companySavedViewSchema>;

export const MAX_COMPANY_SAVED_VIEWS = 12;
