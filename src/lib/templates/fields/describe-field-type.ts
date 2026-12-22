import type { FieldSpec } from "./field-spec";
import { FIELD_TYPE_LABELS } from "./field-type-labels";

// How a question is asked, in words: "Date", or "Choice: Office, Online".
export function describeFieldType({ type, choices }: Pick<FieldSpec, "type" | "choices">): string {
  return FIELD_TYPE_LABELS[type] + (choices.length > 0 ? ": " + choices.map((choice) => choice.label).join(", ") : "");
}
