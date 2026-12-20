import { normalizeResponseTags } from "./normalize-response-tags";

// The tags stored on a response (metadata.responseTags, Oakcloud's key), normalised for reading. Missing or not a list gives [].
export function readResponseTags(metadata: unknown): string[] {
  if (metadata === null || typeof metadata !== "object" || Array.isArray(metadata)) return [];
  const stored = (metadata as Record<string, unknown>).responseTags;
  return Array.isArray(stored) ? normalizeResponseTags(stored) : [];
}
