import { z } from "zod";

// The settings of an AI_REVIEW step, as stored in AutomationStep.config. customContext replaces the default review instructions when set.
export const aiReviewConfigSchema = z
  .object({
    customContext: z.string().trim().max(10000).default(""),
    includeAttachmentNames: z.boolean().default(true),
  })
  .strict();

export type AiReviewConfig = z.infer<typeof aiReviewConfigSchema>;
