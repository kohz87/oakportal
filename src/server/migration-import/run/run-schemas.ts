import { z } from "zod";

// The fields a preview or an import needs. The password is checked for presence only and is never stored.
export const runInputSchema = z.object({
  importId: z.string().min(1).max(64),
  password: z.string().min(1).max(1024),
});

export const confirmedRunInputSchema = runInputSchema.extend({
  confirmation: z.string().max(16),
});
