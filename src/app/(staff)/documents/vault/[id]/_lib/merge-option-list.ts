// The options of a picker, plus the current value when it is not in the list (for example a contact outside the first
// 200), so saving the form never drops a link that is on the record.
export function mergeOptionList<T extends { id: string }>(options: readonly T[], current: readonly T[]): T[] {
  const known = new Set(options.map((option) => option.id));
  return [...options, ...current.filter((item) => !known.has(item.id))];
}
