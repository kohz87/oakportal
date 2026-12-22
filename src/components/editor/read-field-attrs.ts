import { fieldAttrsSchema, type FieldAttrs } from "@/lib/templates/sections/oak-node-schemas";

export const FIELD_DATA = "data-oak-field";

// The field a pasted or printed element stands for, or null when it names none.
export function readFieldAttrs(element: Element): FieldAttrs | null {
  try {
    return fieldAttrsSchema.safeParse(JSON.parse(element.getAttribute(FIELD_DATA) ?? "")).data ?? null;
  } catch {
    return null;
  }
}
