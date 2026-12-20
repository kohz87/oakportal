import type { PublicChoiceOption } from "@/server/forms/public/to-public-option";

// A made-up public option for tests: a value and label, with every other key at its plain default.
export function publicOption(value: string, label: string = value, extra: Partial<PublicChoiceOption> = {}): PublicChoiceOption {
  return {
    value,
    label,
    tooltip: null,
    detailHtml: null,
    other: null,
    defaultSelected: false,
    requiredSelected: false,
    condition: null,
    childMode: "multiple",
    children: [],
    ...extra,
  };
}
