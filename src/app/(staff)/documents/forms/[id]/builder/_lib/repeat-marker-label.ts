// The plain name of a repeat-group marker in the builder. Null for any other question.
export function repeatMarkerLabel(field: { type: string; inputType?: string | null }): string | null {
  if (field.type !== "PAGE_BREAK") return null;
  if (field.inputType === "repeat_start") return "Repeat group start";
  if (field.inputType === "repeat_end") return "Repeat group end";
  return null;
}
