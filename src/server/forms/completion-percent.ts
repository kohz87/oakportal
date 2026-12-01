// Finished responses as a whole percentage of everyone who started: the larger of the people who opened the link and
// finished plus saved drafts, so 1 response out of 385 opens is 0%, not 100%. Null when there is nothing to measure.
export function completionPercent(submitted: number, drafts: number, views = 0): number | null {
  const started = Math.max(views, submitted + drafts);
  return started === 0 ? null : Math.min(100, Math.round((submitted / started) * 100));
}
