// The words of a normalised name. An empty name has no words.
export function tokenizeName(value: string): string[] {
  return value ? value.split(" ").filter(Boolean) : [];
}
