// Names for document tabs in the field placement step: each name whole, so a tab can cut it with an ellipsis in CSS, and the number
// that tells equal names apart (" (1)", " (2)") kept apart from the name, so the cut never takes the number away.
export function tabDocumentNames(names: readonly string[]): { name: string; suffix: string }[] {
  const totals = new Map<string, number>();
  for (const name of names) totals.set(name, (totals.get(name) ?? 0) + 1);
  const seen = new Map<string, number>();
  return names.map((name) => {
    if ((totals.get(name) ?? 0) < 2) return { name, suffix: "" };
    const count = (seen.get(name) ?? 0) + 1;
    seen.set(name, count);
    return { name, suffix: " (" + count + ")" };
  });
}
