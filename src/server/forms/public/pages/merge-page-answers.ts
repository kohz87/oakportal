// The answers to save or check after a page post: the keys of the posted page take what was posted, and every other saved
// answer is kept as it is. Every stored shape is kept (text, lists, a time, a choice with its text), except an ID number
// ({ masked, encrypted }, merged separately by mergeStoredIdAnswers) and a cleared marker ({ cleared: true }).
export function mergePageAnswers(pageKeys: readonly string[], posted: Record<string, unknown>, stored: Record<string, unknown> | null): Record<string, unknown> {
  const merged: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(stored ?? {})) {
    if (value !== null && typeof value === "object" && !Array.isArray(value)) {
      const record = value as Record<string, unknown>;
      if ("encrypted" in record || "masked" in record || record.cleared === true) continue;
    }
    merged[key] = value;
  }
  for (const key of pageKeys) {
    if (Object.hasOwn(posted, key)) merged[key] = posted[key];
  }
  return merged;
}
