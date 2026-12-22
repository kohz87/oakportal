// A stored text value, trimmed and cut to maxLength. Anything that is not text reads as "".
export function readNameCheckText(value: unknown, maxLength: number): string {
  return typeof value === "string" ? value.trim().slice(0, maxLength) : "";
}
