// The form's own wording for a stored answer: the choice itself when it is on the list, else the choice that reads the same once
// spaces, capitals and punctuation are ignored ("firm_service" is "Firm service"). Null when no choice matches.
export function matchChoice(value: string, choices: readonly string[]): string | null {
  if (choices.includes(value)) return value;
  const key = value.trim().toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "");
  if (key === "") return null;
  return choices.find((choice) => choice.trim().toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "") === key) ?? null;
}
