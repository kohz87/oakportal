// The count in the page subtitle: the total, or while searching how many match.
export function companySubtitleCount(total: number, q: string): string {
  if (q) return String(total) + (total === 1 ? " match for “" : " matches for “") + q + "”";
  return String(total) + (total === 1 ? " company" : " companies");
}
