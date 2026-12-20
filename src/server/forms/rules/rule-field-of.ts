import type { RuleField } from "./prune-hidden-answers";

// The part of a question the browser's show or hide rules need. A dropdown also carries its choices, so a typed wording reads as its stored value.
export function ruleFieldOf(field: {
  key: string;
  type: string;
  inputType?: string | null;
  condition?: unknown;
  options: readonly { value: string; label: string }[];
}): RuleField {
  const { key, type, inputType, condition, options } = field;
  return {
    key,
    type,
    inputType,
    condition,
    ...(type === "DROPDOWN" ? { dropdownChoices: options.map(({ value, label }) => ({ value, label })) } : {}),
  };
}
