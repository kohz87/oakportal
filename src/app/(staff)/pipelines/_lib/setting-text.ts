// A saved setting as text for a form field ("" when it is not a string).
export function settingText(value: unknown): string {
  return typeof value === "string" ? value : "";
}
