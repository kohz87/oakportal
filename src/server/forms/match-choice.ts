import type { ChoiceText } from "./answer-choices";

// The form's own wording for a stored answer: the wording of the choice with that value, else the choice that reads the same once
// spaces, capitals and punctuation are ignored ("firm_service" is "Firm service"). Null when no choice matches.
export function matchChoice(value: string, choices: readonly ChoiceText[]): string | null {
  const normalise = (text: string) => text.trim().toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "");
  const list = choices.map((choice) => (typeof choice === "string" ? { value: choice, label: choice } : choice));
  const exact = list.find((choice) => choice.value === value) ?? list.find((choice) => choice.label === value);
  if (exact) return exact.label;
  const key = normalise(value);
  if (key === "") return null;
  return list.find((choice) => normalise(choice.value) === key || normalise(choice.label) === key)?.label ?? null;
}
