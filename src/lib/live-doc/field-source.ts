import { isCompanyDerivedKey } from "@/lib/templates/is-company-derived-key";
import type { LiveSource } from "./live-state-schema";

const RECORD_SOURCES: Readonly<Record<string, LiveSource>> = { contact: "contact", firm: "firm", today: "date" };

// Where the value of a template field comes from when a document is made: the records Oakportal reads itself, an engagement letter's
// agreement, else the batch.
export function fieldSource(key: string): LiveSource {
  const head = key.split(".")[0]!;
  if (isCompanyDerivedKey(key)) return Object.hasOwn(RECORD_SOURCES, head) ? RECORD_SOURCES[head]! : "company";
  return head === "agreement" ? "agreement" : "batch";
}
