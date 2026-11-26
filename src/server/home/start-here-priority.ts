import type { HomeSource } from "./home-item";

// Most urgent first: overdue deadlines, then overdue tasks, then envelopes, approvals, billing gaps and requests.
export const START_HERE_ORDER: readonly HomeSource[] = [
  "overdue-deadline",
  "overdue-task",
  "attention-envelope",
  "pending-approval",
  "coverage-error",
  "overdue-request",
];

// Where a source sits in START_HERE_ORDER; an unknown source sorts last.
export function startHerePriority(source: HomeSource): number {
  const at = START_HERE_ORDER.indexOf(source);
  return at === -1 ? START_HERE_ORDER.length : at;
}
