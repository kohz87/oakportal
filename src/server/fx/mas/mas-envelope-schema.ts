import { z } from "zod";

// The MAS gateway wraps its records as { name, elements: [record, ...] }. Record fields are strings.
export const masEnvelopeSchema = z.object({
  name: z.string().optional(),
  elements: z.array(z.record(z.string(), z.string().optional())),
});
