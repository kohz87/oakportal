// Reads one saved setting as text for an input's default value. Missing values give "".
export function fieldText(values: Record<string, unknown>, key: string): string {
  const value = values[key];
  return typeof value === "string" || typeof value === "number" ? String(value) : "";
}
