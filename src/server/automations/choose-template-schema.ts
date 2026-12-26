import { z } from "zod";

// The choice of "Choose template" for a step whose own template is gone.
export const chooseTemplateSchema = z.object({ stepRunId: z.string().trim().min(1).max(64), templateId: z.string().trim().min(1, "Choose a template.").max(64) }).strict();
