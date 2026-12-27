import { safeNextPath } from "@/lib/surface/safe-next-path";

const BATCH = "/documents/generate?draft=";

// The way back to the batch of documents an agreement was started from (?back=), or null when it was started from anywhere else. Only a saved batch of this site counts.
export function batchBackHref(back: unknown): string | null {
  return typeof back === "string" && back.startsWith(BATCH) && safeNextPath(back) === back ? back : null;
}
