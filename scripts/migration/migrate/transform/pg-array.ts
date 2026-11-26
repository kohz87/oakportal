// Parses a Postgres array literal ("{a,b}") that the driver returned as text, such as an enum array.
// Values here are enum labels and simple words, so quoting and escapes are not needed.
export function parsePgArray(text: string): string[] {
  const inner = text.trim().replace(/^\{/, "").replace(/\}$/, "").trim();
  if (inner === "") return [];
  return inner.split(",").map((part) => part.trim().replace(/^"(.*)"$/, "$1"));
}
