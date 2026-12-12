// "Waiting for A", "Waiting for A and B", "Waiting for A, B and C"; null when nobody is waited for.
export function waitingForText(names: readonly string[]): string | null {
  if (names.length === 0) return null;
  const last = names[names.length - 1] ?? "";
  const earlier = names.slice(0, -1);
  const joined = earlier.length > 0 ? earlier.join(", ") + " and " + last : last;
  return "Waiting for " + joined;
}
