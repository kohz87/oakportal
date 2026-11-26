// One stored answer as plain text: text as is, files as a count, an ID number as its stored mask.
export function responseAnswerText(value: unknown): string {
  if (typeof value === "string") return value;
  if (Array.isArray(value)) return value.length === 0 ? "" : value.length + (value.length === 1 ? " file" : " files");
  if (value && typeof value === "object" && typeof (value as { masked?: unknown }).masked === "string") return (value as { masked: string }).masked;
  return "";
}
