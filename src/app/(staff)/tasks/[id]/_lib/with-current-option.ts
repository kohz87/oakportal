export type OptionItem = { value: string; label: string };

// Adds the current value to a select when the list does not include it, for example a capped list or an inactive member.
export function withCurrentOption(options: readonly OptionItem[], current: { id: string; name: string | null } | null): OptionItem[] {
  if (!current || options.some((option) => option.value === current.id)) return [...options];
  return [...options, { value: current.id, label: current.name ?? current.id }];
}
