import type { OrderQuestion } from "./restore-dropped-order-form";

// Reads a form-question row (the backup's, or one from Oakportal) as the small shape the ordering works on.
export function restoreDroppedAsQuestion(row: Record<string, unknown>): OrderQuestion {
  return {
    id: String(row.id),
    key: String(row.key),
    label: typeof row.label === "string" ? row.label : null,
    type: String(row.type),
    inputType: typeof row.inputType === "string" ? row.inputType : null,
    validation: row.validation ?? null,
    condition: row.condition ?? null,
    position: Number(row.position ?? 0),
  };
}
