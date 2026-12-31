const LONGEST = 200;

// A value of Sentroweb's answer as short plain text; null when there is none.
export function plainTextOf(value: unknown): string | null {
  if (typeof value === "number" && Number.isFinite(value)) return String(value);
  if (typeof value !== "string") return null;
  const text = value.replace(/\s+/g, " ").trim();
  return text && text !== "None" ? text.slice(0, LONGEST) : null;
}
