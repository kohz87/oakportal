import { fieldLabel } from "@/lib/labels/field-label";
import { ownValue } from "@/lib/own-value";
import { HIDDEN_CONTACT_KEY } from "@/lib/templates/hidden-contact-key";
import { isUnknownField } from "./is-unknown-field";

// What a field that is still empty is called in a message: its name in words, or, when nobody knows it, as it was typed. names: what the document calls its fields, by key.
export function missingFieldName(key: string, names: Readonly<Record<string, string>>): string {
  if (key === HIDDEN_CONTACT_KEY) return "a contact detail";
  const name = ownValue(names, key);
  return isUnknownField(key, name) ? "“" + key + "” (not a known field)" : (name ?? fieldLabel(key));
}
