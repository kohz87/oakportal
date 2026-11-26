// True when two contacts have at least one comparable email or phone value in common.
export function sharesAValue(first: readonly string[] | undefined, second: readonly string[] | undefined): boolean {
  if (!first || !second || first.length === 0 || second.length === 0) return false;
  const known = new Set(first);
  return second.some((value) => known.has(value));
}
