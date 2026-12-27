import type { FieldSpec } from "./field-spec";

const RANK: Record<FieldSpec["source"], number> = { set: 0, stored: 1, inferred: 2 };

// One spec per key across several templates: the first "set" spec, else the first "stored", else the first. Sorted by key.
// A question any of them names as the document's year stays named, and one that any of them needs is needed.
export function mergeFieldSpecs(lists: readonly (readonly FieldSpec[])[]): FieldSpec[] {
  const byKey = new Map<string, FieldSpec>();
  for (const list of lists) {
    for (const spec of list) {
      const current = byKey.get(spec.key);
      const best = !current || RANK[spec.source] < RANK[current.source] ? spec : current;
      const { optional, ...rest } = best;
      byKey.set(spec.key, { ...rest, ...(optional && (current ?? spec).optional && spec.optional ? { optional } : {}), ...(current?.documentYear || spec.documentYear ? { documentYear: true as const } : {}) });
    }
  }
  return [...byKey.values()].sort((a, b) => (a.key < b.key ? -1 : a.key > b.key ? 1 : 0));
}
