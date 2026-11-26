import type { SelectOption } from "@/components/ui";
import { identificationTypeOptions } from "./identification-type-options";

export interface EditIdType {
  storedType: string | null;
}

// Options for the ID type select. Editing keeps a stored type selectable even when this list does not offer it,
// and a contact with no stored type gets a blank choice, so saving never changes the ID type by accident.
export function idTypeSelectOptions(contactType: string, edit: EditIdType | null): SelectOption[] {
  const base = identificationTypeOptions(contactType);
  if (!edit) return base;
  if (!edit.storedType) return [{ value: "", label: "Not recorded" }, ...base];
  const stored = edit.storedType;
  const offered = base.some((option) => typeof option !== "string" && option.value === stored);
  return offered ? base : [{ value: stored, label: stored }, ...base];
}
