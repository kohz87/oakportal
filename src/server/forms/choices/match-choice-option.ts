// The option a typed or posted value means: an exact match first, then a match ignoring the spaces at either end.
export function matchChoiceOption<T extends { value: string }>(options: readonly T[], text: string): T | null {
  const exact = options.find((option) => option.value === text);
  if (exact) return exact;
  const wanted = text.trim();
  if (wanted === "") return null;
  return options.find((option) => option.value.trim() === wanted) ?? null;
}
