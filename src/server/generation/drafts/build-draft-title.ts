// "Board resolution + 2 more for 3 companies", or "Empty draft" when nothing is picked yet.
export function buildDraftTitle(templateNames: readonly string[], templateCount: number, companyCount: number): string {
  const first = templateNames[0];
  if (!first) return companyCount > 0 ? "Draft for " + companyCount + (companyCount === 1 ? " company" : " companies") : "Empty draft";
  const more = templateCount - 1;
  const what = more > 0 ? first + " + " + more + " more" : first;
  return companyCount > 0 ? what + " for " + companyCount + (companyCount === 1 ? " company" : " companies") : what;
}
