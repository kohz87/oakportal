import { z } from "zod";

// undefined leaves that link alone; null removes it. At least one of the two must be given.
export const linkResponseSchema = z
  .object({
    submissionId: z.string().trim().min(1).max(64),
    companyId: z.string().trim().min(1).max(64).nullish(),
    contactId: z.string().trim().min(1).max(64).nullish(),
  })
  .refine((data) => data.companyId !== undefined || data.contactId !== undefined, {
    message: "Choose a company or a contact to link.",
  });

export type LinkResponseInput = {
  submissionId: string;
  companyId?: string | null;
  contactId?: string | null;
};
