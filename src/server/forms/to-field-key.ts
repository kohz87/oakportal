// The answer key for a field, derived from its label: "Full name" becomes "full_name". Unique keys are added by the caller.
export function toFieldKey(label: string): string {
  const key = label
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 48)
    .replace(/_+$/g, "");
  return key || "field";
}
