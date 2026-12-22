import { isRecord } from "@/lib/db/is-record";

// The template a "Prepare a document" step's stored settings name, or null. The settings hold a list with one template at most.
export function stepTemplateId(config: unknown): string | null {
  const ids = isRecord(config) && Array.isArray(config.templateIds) ? config.templateIds : [];
  return typeof ids[0] === "string" ? ids[0] : null;
}
