// What one stored answer shows on screen. ID numbers show their stored mask; file answers show a count.
export function answerDisplay(value: unknown): string {
  if (value === null || value === undefined) return "";
  if (typeof value === "string") return value;
  if (Array.isArray(value)) return value.length === 0 ? "" : value.length + (value.length === 1 ? " file" : " files");
  if (typeof value === "object" && "masked" in value && typeof (value as { masked: unknown }).masked === "string") {
    return (value as { masked: string }).masked;
  }
  return "";
}
