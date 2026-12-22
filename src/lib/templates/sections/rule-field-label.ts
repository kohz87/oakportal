import { fieldLabel } from "@/lib/labels/field-label";
import { PLACEHOLDER_CATALOGUE } from "@/lib/templates/placeholder-catalogue";

// A rule's field as the Insert field menu and the questions name it, in the editor and in the history.
export function ruleFieldLabel(key: string): string {
  return PLACEHOLDER_CATALOGUE.find((entry) => entry.key === key)?.label ?? fieldLabel(key);
}
