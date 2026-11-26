import { z } from "zod";

export const completeRequestSchema = z.object({
  purpose: z.string().trim().min(1, "Say what the completion is for").max(100),
  messages: z
    .array(z.object({ role: z.enum(["system", "user", "assistant"]), content: z.string() }))
    .min(1, "Send at least one message"),
  model: z.string().min(1).optional(),
  maxTokens: z.number().int().positive().max(32000).optional(),
});
