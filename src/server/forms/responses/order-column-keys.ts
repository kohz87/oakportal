// The column keys in the order the form's table settings name them. Keys named there that exist come first, in that order; the rest keep
// their default order. Unknown ids are ignored and a duplicate appears once.
export function orderColumnKeys(defaultKeys: readonly string[], columnOrder: readonly string[]): string[] {
  const known = new Set(defaultKeys);
  const seen = new Set<string>();
  const out: string[] = [];
  for (const key of columnOrder) {
    if (known.has(key) && !seen.has(key)) {
      seen.add(key);
      out.push(key);
    }
  }
  for (const key of defaultKeys) {
    if (!seen.has(key)) {
      seen.add(key);
      out.push(key);
    }
  }
  return out;
}
