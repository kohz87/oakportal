import type { LiveState } from "@/lib/live-doc/live-state-schema";
import { readLiveField } from "@/lib/live-doc/read-live-field";
import { printFieldLook } from "@/lib/templates/field-look/print-field-look";
import type { FieldLook } from "@/lib/templates/field-look/field-look-types";
import type { FieldAttrs } from "@/lib/templates/sections/oak-node-schemas";

// The words a field shows, for copying it as text: its value, or its name in brackets while it is blank.
export function shownFieldText(state: LiveState | null, attrs: FieldAttrs, look: FieldLook | null = null): string {
  const field = state && readLiveField(state, attrs);
  return field?.value.trim() ? printFieldLook(field.value, look) : "[" + (field?.label ?? attrs.key) + "]";
}
