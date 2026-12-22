import type { LiveState } from "@/lib/live-doc/live-state-schema";
import { readLiveField } from "@/lib/live-doc/read-live-field";
import type { FieldAttrs } from "@/lib/templates/sections/oak-node-schemas";

// The words a field shows, for copying it as text: its value, or its name in brackets while it is blank.
export function shownFieldText(state: LiveState | null, attrs: FieldAttrs): string {
  const field = state && readLiveField(state, attrs);
  return field?.value.trim() ? field.value : "[" + (field?.label ?? attrs.key) + "]";
}
