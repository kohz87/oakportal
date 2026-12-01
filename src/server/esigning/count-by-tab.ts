import { ENVELOPE_TAB_KEYS, TAB_STATUSES, type EnvelopeTabKey } from "./envelope-tabs";

// Counts for the five tabs from counts by status (already narrowed by the search, when there is one).
export function countsByTab(byStatus: Record<string, number>): Record<EnvelopeTabKey, number> {
  const result = {} as Record<EnvelopeTabKey, number>;
  for (const key of ENVELOPE_TAB_KEYS) {
    const statuses = TAB_STATUSES[key];
    result[key] = statuses === null
      ? Object.values(byStatus).reduce((sum, value) => sum + value, 0)
      : statuses.reduce((sum, status) => sum + (byStatus[status] ?? 0), 0);
  }
  return result;
}
