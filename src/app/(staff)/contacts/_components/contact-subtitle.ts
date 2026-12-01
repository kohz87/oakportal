// The contacts page subtitle: the total, or while a search or type filter is on, how many of them match.
export function contactSubtitle(total: number, matching: number, filtered: boolean): string {
  if (!filtered) return total + " individual and corporate contacts";
  return matching + " of " + total + (total === 1 ? " contact matches" : " contacts match");
}
