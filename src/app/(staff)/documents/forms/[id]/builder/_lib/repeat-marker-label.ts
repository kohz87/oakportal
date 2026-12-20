// The plain name of a repeat-group marker or a divider line in the builder. Null for any other question.
import { readInputType } from "@/lib/forms/input-type";

export function repeatMarkerLabel(field: { type: string; inputType?: string | null }): string | null {
  if (field.type !== "PAGE_BREAK") return null;
  const inputType = readInputType(field.inputType);
  if (inputType === "repeat_start") return "Repeating section start";
  if (inputType === "repeat_end") return "Repeating section end";
  if (inputType === "block_divider") return "Divider line";
  return null;
}
