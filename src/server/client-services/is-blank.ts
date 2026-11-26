// True for undefined, null and blank strings: a parameter with no usable value.
export function isBlank(value: unknown): boolean {
  return value === undefined || value === null || (typeof value === "string" && value.trim() === "");
}
