import { z } from "zod";

// Decrypted settings of an AI connector (configEncrypted).
export const aiConnectorConfigSchema = z.object({
  provider: z.string().min(1),
  apiKey: z.string().min(1),
  defaultModel: z.string().min(1),
  purposeModels: z.record(z.string(), z.string()).default({}),
});
