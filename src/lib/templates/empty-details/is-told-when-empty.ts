// Whether a detail of a listed person that is empty and prints nothing is told as left blank. "Is a company" is not: empty is its answer, no. Neither is one of the two parts of a resolution, which is no detail of a person.
export function isToldWhenEmpty(key: string): boolean {
  return !key.startsWith("resolution.") && (key.startsWith("item.") || !key.endsWith(".isCorporate"));
}
