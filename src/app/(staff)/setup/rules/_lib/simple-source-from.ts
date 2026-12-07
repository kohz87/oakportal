import { isRecord } from "@/lib/db/is-record";
import type { SimpleSource } from "./simple-expression-draft";

const FIELD_SOURCES: readonly SimpleSource[] = ["financialYearEnd", "accountsDueDate", "incorporationDate"];

// The simple source a stored date source maps to, or null when the simple fields cannot show it.
export function simpleSourceFrom(stored: unknown): SimpleSource | null {
  if (!isRecord(stored)) return null;
  const keys = Object.keys(stored).sort().join(",");
  const kind = stored.kind;
  if (keys === "kind" && (kind === "CYCLE_START" || kind === "CYCLE_END")) return kind;
  if (keys === "field,kind" && kind === "COMPANY_FIELD") {
    return FIELD_SOURCES.find((source) => source === stored.field) ?? null;
  }
  return null;
}
