// True when a stored answer is a choice object ({ value, ... }) or a list holding one. A plain string or a list of strings is not.
export function hasChoiceObject(value: unknown): boolean {
  const isChoice = (item: unknown): boolean => !!item && typeof item === "object" && !Array.isArray(item) && typeof (item as { value?: unknown }).value === "string";
  return Array.isArray(value) ? value.some(isChoice) : isChoice(value);
}
