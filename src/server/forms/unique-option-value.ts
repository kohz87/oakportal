// A value for a new option row: its label, or the label with a number after it when that value is already taken. Records the value.
export function uniqueOptionValue(label: string, taken: Set<string>): string {
  const base = label.trim() === "" ? "Option" : label.trim();
  let candidate = base;
  for (let n = 2; taken.has(candidate); n += 1) candidate = base + " " + n;
  taken.add(candidate);
  return candidate;
}
