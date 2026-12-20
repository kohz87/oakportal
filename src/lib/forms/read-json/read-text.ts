// Trimmed text from a stored value. Anything that is not a string, or is empty once trimmed, reads as null. Text longer
// than maxLength is cut to it by default, or dropped (null) when over is "drop".
export function readText(raw: unknown, maxLength: number, over: "cut" | "drop" = "cut"): string | null {
  if (typeof raw !== "string") return null;
  const text = raw.trim();
  if (text === "") return null;
  if (text.length <= maxLength) return text;
  return over === "drop" ? null : text.slice(0, maxLength);
}
