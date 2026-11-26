import { z } from "zod";

// Decrypted settings of an SMTP connector (configEncrypted).
export const smtpConfigSchema = z.object({
  host: z.string().min(1),
  port: z.coerce.number().int().min(1).max(65535),
  secure: z.boolean(),
  user: z.string().default(""),
  pass: z.string().default(""),
  fromAddress: z.email(),
  fromName: z.string().default(""),
});

export type SmtpSettings = z.output<typeof smtpConfigSchema>;
