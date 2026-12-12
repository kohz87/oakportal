// Short labels for document tabs in the field placement step. A long name keeps the part that differs from the others, so two
// documents with the same start stay tellable apart. Names that still match get " (1)", " (2)". The full name is kept for
// screen readers by the caller.
export function tabDocumentNames(names: readonly string[], limit = 28): string[] {
  const commonPrefix = (a: string, b: string): number => {
    let n = 0;
    while (n < a.length && n < b.length && a[n] === b[n]) n += 1;
    return n;
  };
  const labels = names.map((name, index) => {
    if (name.length <= limit) return name;
    let shared = 0;
    names.forEach((other, otherIndex) => {
      if (otherIndex !== index) shared = Math.max(shared, commonPrefix(name, other));
    });
    if (shared <= 12) return name.slice(0, 14) + "…" + name.slice(-12);
    const start = Math.max(8, shared - 4);
    const rest = name.slice(start + 18);
    return name.slice(0, 8) + "…" + name.slice(start, start + 18) + (rest ? "…" : "");
  });
  const totals = new Map<string, number>();
  for (const label of labels) totals.set(label, (totals.get(label) ?? 0) + 1);
  const seen = new Map<string, number>();
  return labels.map((label) => {
    if ((totals.get(label) ?? 0) < 2) return label;
    const count = (seen.get(label) ?? 0) + 1;
    seen.set(label, count);
    return label + " (" + count + ")";
  });
}
