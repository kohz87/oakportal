import { z } from "zod";

export const mailMessageSchema = z.object({
  to: z.array(z.email()).min(1, "Add at least one recipient"),
  cc: z.array(z.email()).optional(),
  subject: z.string().trim().min(1, "Subject is required").max(300),
  text: z.string().min(1, "Message body is required"),
  html: z.string().optional(),
  attachments: z.array(z.object({ name: z.string().trim().min(1).max(255), storedFileId: z.string().min(1) })).optional(),
});
