export const PROBLEMS_PREFIX = "Finished with problems: ";

// How a job that carries on past failures ends. All its work failed: the job fails, so it shows red and on Home. Some of it failed: it
// succeeds with a detail that starts with PROBLEMS_PREFIX, which the Jobs card shows in amber. done counts what worked (what was looked
// at and needed nothing may count too); work that was not tried counts in neither.
export function jobResult(detail: string, done: number, failed: number): string {
  if (failed === 0) return detail;
  if (done === 0) throw new Error(detail);
  return PROBLEMS_PREFIX + detail;
}
