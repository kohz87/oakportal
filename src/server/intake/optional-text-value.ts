// A proposal value as text: undefined stays undefined (not part of the proposal), blank or non-text becomes null.
export function optionalTextValue(value: unknown): string | null | undefined {
  return value === undefined ? undefined : typeof value === "string" && value !== "" ? value : null;
}
