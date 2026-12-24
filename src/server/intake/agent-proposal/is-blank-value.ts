// Whether a proposal value says nothing: not given, empty text or an empty list.
export function isBlankValue(value: unknown): boolean {
  return value === null || value === undefined || value === "" || (Array.isArray(value) && value.length === 0);
}
