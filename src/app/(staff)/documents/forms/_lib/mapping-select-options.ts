import type { SelectOption } from "@/components/ui";
import { MAPPING_TARGETS } from "@/server/forms/mapping-targets";

// Choices for the "Record field" select: not mapped first, then each record field.
export const MAPPING_SELECT_OPTIONS: SelectOption[] = [
  { value: "", label: "Not mapped" },
  ...MAPPING_TARGETS.map((target) => ({ value: target.key, label: target.label, group: target.record === "company" ? "Company" : "Contact" })),
];
