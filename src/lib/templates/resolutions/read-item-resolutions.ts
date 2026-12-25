import { z } from "zod";
import { resolutionItemSchema, type ResolutionList } from "./resolution-list-schema";

const STORED = z.object({ resolutions: z.object({ subject: z.string(), items: z.array(resolutionItemSchema) }) });

// The resolutions a document of a batch was started with (configuration.resolutions), so making it later, or again, gives the same ones. Null for one from before the list.
export function readItemResolutions(configuration: unknown): ResolutionList | null {
  return STORED.safeParse(configuration).data?.resolutions ?? null;
}
