// Tags as Oakcloud keeps them: trimmed, runs of spaces collapsed, cut at 48 characters, no empty or case-insensitive duplicates (the first
// spelling wins), at most 20. Anything that is not a string is dropped.
export function normalizeResponseTags(values: readonly unknown[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const value of values) {
    if (typeof value !== "string") continue;
    const text = value.replace(/\s+/g, " ").trim().slice(0, 48).trim();
    if (text === "") continue;
    const key = text.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(text);
    if (out.length === 20) break;
  }
  return out;
}
