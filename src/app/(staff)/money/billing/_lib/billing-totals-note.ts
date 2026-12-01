// The line under a billing table about the total of all its lines, or null when the table's own foot row already says it all.
// loaded is how many lines the page holds (the list is capped), matching how many the filters match, text the money total.
// Waived and cancelled lines are never in a total.
export function billingTotalsNote(loaded: number, matching: number, pageSize: number, text: string): string | null {
  if (loaded < matching) return "Total of the first " + loaded + " of " + matching + " lines: " + text + ". Waived and cancelled lines are not counted.";
  if (loaded > pageSize) return "Total of all " + loaded + " lines: " + text + ". Waived and cancelled lines are not counted.";
  return null;
}
