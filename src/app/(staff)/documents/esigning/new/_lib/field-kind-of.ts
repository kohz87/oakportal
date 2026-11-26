import type { FieldKind } from "./wizard-types";

// Maps a stored field type to the four the wizard places. Other stored types are shown as text.
export function fieldKindOf(type: string): FieldKind {
  if (type === "SIGNATURE" || type === "INITIALS" || type === "DATE_SIGNED" || type === "NAME" || type === "CHECKBOX") {
    return type;
  }
  return "TEXT";
}
