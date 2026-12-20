import type { StoredChoiceAnswer } from "@/server/forms/choices/choice-answer-types";

// The answer entry for one option (matched by its stored value, ignoring outer spaces), or undefined when the option is not in it.
export function findChoiceEntry(items: readonly StoredChoiceAnswer[], value: string): StoredChoiceAnswer | undefined {
  return items.find((item) => (typeof item === "string" ? item : item.value).trim() === value.trim());
}
