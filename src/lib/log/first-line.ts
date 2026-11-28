const MAX_LENGTH = 200;

// The first non-empty line of a text, shortened. Later lines of a database error can carry the failing call's arguments.
export function firstLine(text: string): string {
  const line = text.split("\n").map((part) => part.trim()).find((part) => part.length > 0) ?? "";
  return line.length > MAX_LENGTH ? line.slice(0, MAX_LENGTH) + "..." : line;
}
