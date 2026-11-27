import { z } from "zod";

export const MAX_SPLIT_PARTS = 50;

export const splitVaultSchema = z.object({
  documentId: z.string().trim().min(1).max(64),
  ranges: z
    .array(z.object({ from: z.number().int().min(1), to: z.number().int().min(1) }))
    .min(2, "Choose at least one place to split.")
    .max(MAX_SPLIT_PARTS, "A document can be split into at most " + MAX_SPLIT_PARTS + " parts."),
});
