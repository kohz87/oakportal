// How many companies one batch may hold: 100 documents across the chosen templates, and never more than 25 companies.
export function companyLimit(templateCount: number): number {
  return Math.min(25, Math.floor(100 / Math.max(1, templateCount)));
}
