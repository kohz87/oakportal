import { z } from "zod";

// The reply the model must send. Limits are Oakcloud's (form-ai.service.ts): a summary of 4000, 12 tags of 120, 8 sections, 20 items or entries.
const sectionSchema = z.object({
  title: z.string().trim().min(1).max(120),
  type: z.enum(["text", "bullet_list", "key_value"]),
  content: z.string().trim().max(4000).nullable().optional(),
  items: z.array(z.string().trim().min(1).max(500)).max(20).optional(),
  entries: z
    .array(
      z.object({
        label: z.string().trim().min(1).max(120),
        value: z.string().trim().min(1).max(1000),
      }),
    )
    .max(20)
    .optional(),
});

export const aiReviewReplySchema = z.object({
  reviewRequired: z.boolean(),
  severity: z.enum(["low", "medium", "high"]).nullable().optional(),
  summary: z.string().trim().max(4000).nullable().optional(),
  tags: z.array(z.string().trim().min(1).max(120)).max(12).optional(),
  sections: z.array(sectionSchema).max(8).optional(),
});

export type AiReviewReply = z.infer<typeof aiReviewReplySchema>;
