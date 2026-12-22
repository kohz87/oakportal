import { z } from "zod";

// The choice of "Choose company" for a step that is waiting for a company.
export const chooseCompanySchema = z
  .object({
    stepRunId: z.string().trim().min(1).max(64),
    companyId: z.string().trim().min(1, "Choose a company.").max(64),
  })
  .strict();
