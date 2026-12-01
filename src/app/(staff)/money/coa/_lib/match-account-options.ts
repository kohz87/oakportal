export type AccountPickerOption = { value: string; label: string };

// The account choices whose label contains every word typed (ignoring case), at most "limit" of them. Blank text gives the first ones.
export function matchAccountOptions(options: readonly AccountPickerOption[], text: string, limit = 50): AccountPickerOption[] {
  const words = text.toLowerCase().split(/\s+/).filter(Boolean);
  return options.filter((option) => words.every((word) => option.label.toLowerCase().includes(word))).slice(0, limit);
}
