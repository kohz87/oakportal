// Keys from the list that have no text in the values.
export function missingMasterValues(keys: readonly string[], values: Readonly<Record<string, string>>): string[] {
  return keys.filter((key) => (values[key] ?? "").trim() === "");
}

