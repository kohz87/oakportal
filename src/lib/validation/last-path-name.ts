// The last named (string) step of an issue path, or null when the path has none.
export function lastPathName(path: readonly PropertyKey[]): string | null {
  return [...path].reverse().find((step): step is string => typeof step === "string") ?? null;
}
