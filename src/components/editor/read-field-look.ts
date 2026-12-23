import { fieldLookOf } from "@/lib/templates/field-look/field-look-of";
import { FIELD_LOOK, type FieldLook } from "@/lib/templates/field-look/field-look-types";

// How a copied field prints, from the attribute that carries it; null when it is not one of ours.
export function readFieldLook(json: string | null): FieldLook | null {
  try {
    return fieldLookOf([{ type: FIELD_LOOK, attrs: JSON.parse(json ?? "null") as Record<string, unknown> }]);
  } catch {
    return null;
  }
}
