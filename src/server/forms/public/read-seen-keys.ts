import { asJsonRecord } from "@/lib/forms/read-json/as-json-record";

// The questions a draft's pages have already shown, from its metadata; null when it keeps no such list.
export function readSeenKeys(metadata: unknown): string[] | null {
  const list = asJsonRecord(metadata)["seenKeys"];
  return Array.isArray(list) ? list.filter((key): key is string => typeof key === "string") : null;
}
