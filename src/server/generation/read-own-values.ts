import { z } from "zod";

const STORED = z.object({ ownValues: z.record(z.string(), z.string()) });

// The shared values a person typed for one document only (configuration.ownValues): they stand in for the batch's. Empty for an item with none,
// and for damaged data.
export function readOwnValues(configuration: unknown): Record<string, string> {
  const parsed = STORED.safeParse(configuration);
  return parsed.success ? parsed.data.ownValues : {};
}
