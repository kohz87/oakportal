// A stable key for each person in a list: their name in lower case, with "#2", "#3" for a repeated name. The questions and the document
// build the list the same way, so the key finds the same person.
export function personKeys(names: readonly string[]): string[] {
  const seen = new Map<string, number>();
  return names.map((name) => {
    const base = name.trim().toLowerCase();
    const count = (seen.get(base) ?? 0) + 1;
    seen.set(base, count);
    return count === 1 ? base : base + "#" + count;
  });
}
