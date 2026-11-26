import type { SelectOption } from "@/components/ui";
import { humanizeEnum } from "@/lib/labels/humanize-enum";

// Select options for an enum list, with a first "Not set" choice that clears the field.
export function enumOptions(values: readonly string[]): SelectOption[] {
  return [{ value: "", label: "Not set" }, ...values.map((value) => ({ value, label: humanizeEnum(value) }))];
}
