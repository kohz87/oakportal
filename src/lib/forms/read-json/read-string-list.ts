// A list of short texts from a stored array. Anything that is not an array gives an empty list. Only strings are kept,
// trimmed; empty items and items longer than maxLength are dropped and the rest keep their order. Optionally lower-cases
// the items and drops repeats (the first one wins). The first maxItems are returned.
export interface StringListLimits {
  maxItems: number;
  maxLength: number;
  dedupe?: boolean;
  lower?: boolean;
}

export function readStringList(raw: unknown, limits: StringListLimits): string[] {
  if (!Array.isArray(raw)) return [];
  const out: string[] = [];
  for (const item of raw) {
    if (typeof item !== "string") continue;
    let text = item.trim();
    if (text === "" || text.length > limits.maxLength) continue;
    if (limits.lower) text = text.toLowerCase();
    if (limits.dedupe && out.includes(text)) continue;
    out.push(text);
  }
  return out.slice(0, limits.maxItems);
}
