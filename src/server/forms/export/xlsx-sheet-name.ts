// A worksheet name Excel accepts: no [ ] : * ? / \, at most 31 characters, "Sheet" when nothing is left, and unique without regard to case
// (a repeat gets " 2", " 3"...).
export function xlsxSheetName(wanted: string, used: ReadonlySet<string>): string {
  const maxLength = 31;
  const base = wanted.replace(/[[\]:*?/\\]/g, "").trim().slice(0, maxLength).trim() || "Sheet";
  const taken = (name: string): boolean => {
    const lower = name.toLowerCase();
    return [...used].some((existing) => existing.toLowerCase() === lower);
  };
  let name = base;
  for (let n = 2; taken(name); n++) {
    const suffix = " " + n;
    name = base.slice(0, maxLength - suffix.length).trim() + suffix;
  }
  return name;
}
