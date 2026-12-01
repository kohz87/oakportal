import type { HomeSource } from "./home-item";

const CATEGORY: Partial<Record<HomeSource, string>> = {
  "overdue-deadline": "overdue work",
  "overdue-task": "overdue work",
  "overdue-request": "overdue work",
  coverage: "billing gaps",
  "coverage-error": "billing gaps",
  "duplicate-charge": "billing gaps",
  "attention-envelope": "e-signing problems",
  "failed-envelope": "e-signing problems",
  "failed-batch": "failed files",
  "failed-extraction": "failed files",
  "failed-connector": "failed files",
};

// The kinds of trouble the rows that need a fix are about, in the order they first appear and without repeats, for the Home subtitle.
// A row of another kind (an approval, something due this week) adds none.
export function needFixCategories(sources: readonly HomeSource[]): string[] {
  const found: string[] = [];
  for (const source of sources) {
    const label = CATEGORY[source];
    if (label && !found.includes(label)) found.push(label);
  }
  return found;
}
