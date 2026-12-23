import { HIDDEN_CONTACT_KEY } from "@/lib/templates/hidden-contact-key";

// What a field with no data is called after generating. labelOf names every ordinary field.
export function missingKeyLabel(key: string, labelOf: (key: string) => string): string {
  return key === HIDDEN_CONTACT_KEY ? "a contact detail" : labelOf(key);
}
