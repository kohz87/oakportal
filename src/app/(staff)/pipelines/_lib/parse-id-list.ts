// Reads a JSON list of ids from a form field. Returns null when the text is not a list of strings.
export function parseIdList(raw: string | undefined): string[] | null {
  if (!raw) return null;
  try {
    const value: unknown = JSON.parse(raw);
    if (!Array.isArray(value)) return null;
    return value.every((item) => typeof item === "string") ? (value as string[]) : null;
  } catch {
    return null;
  }
}
