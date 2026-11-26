import type { SimpleSource } from "./simple-expression-draft";

// The stored date source for a simple source choice.
export function toDateSource(source: SimpleSource): Record<string, unknown> {
  if (source === "CYCLE_START") return { kind: "CYCLE_START" };
  if (source === "CYCLE_END") return { kind: "CYCLE_END" };
  return { kind: "COMPANY_FIELD", field: source };
}
