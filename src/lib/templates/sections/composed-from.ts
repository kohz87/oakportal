import { z } from "zod";

// Where a template made from sections came from, stored in the details of its first version.
export const composedFromSchema = z.object({
  sources: z.array(z.object({ templateId: z.string(), name: z.string(), version: z.int(), sections: z.int() })),
});
export type ComposedFrom = z.infer<typeof composedFromSchema>;
