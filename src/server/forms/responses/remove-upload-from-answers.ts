// A copy of the answers with each id removed: a string answer equal to an id becomes "", an id inside a list is dropped, and repeat-group
// entries are walked the same way. Imported answers hold the upload id, new ones the file id; the caller passes both. Other values are kept.
export function removeUploadFromAnswers(answers: Record<string, unknown>, ids: readonly string[]): Record<string, unknown> {
  const drop = new Set(ids);
  const strip = (value: unknown): unknown => {
    if (typeof value === "string") return drop.has(value) ? "" : value;
    if (Array.isArray(value)) return value.filter((item) => !(typeof item === "string" && drop.has(item))).map(strip);
    if (value !== null && typeof value === "object") {
      return Object.fromEntries(Object.entries(value).map(([key, inner]) => [key, strip(inner)]));
    }
    return value;
  };
  return Object.fromEntries(Object.entries(answers).map(([key, value]) => [key, strip(value)]));
}
