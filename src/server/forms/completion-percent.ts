// Finished responses as a whole percentage of finished plus open drafts; null when there is nothing to measure.
export function completionPercent(submitted: number, drafts: number): number | null {
  const total = submitted + drafts;
  return total === 0 ? null : Math.round((submitted / total) * 100);
}
