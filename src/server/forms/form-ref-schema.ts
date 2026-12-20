import { z } from "zod";

export const formRefSchema = z.object({ formId: z.string().trim().min(1).max(64) });
