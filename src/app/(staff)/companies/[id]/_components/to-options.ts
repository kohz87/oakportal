import type { SelectOption } from "@/components/ui";
import { humanizeEnum } from "@/lib/labels/humanize-enum";

// Enum values to select options, labelled in sentence case.
export function toOptions(values: readonly string[]): SelectOption[] {
  return values.map((value) => ({ value, label: humanizeEnum(value) }));
}
