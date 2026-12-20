// The words a response list can be filtered by. Only types and one constant: the readers live in their own files.
export const RESPONSE_STATUS_FILTERS = ["all", "new", "needs_follow_up", "reviewed", "archived", "flagged", "intake"] as const;

export type ResponseStatusFilter = (typeof RESPONSE_STATUS_FILTERS)[number];

export interface ResponseFilter {
  status: ResponseStatusFilter;
  q: string;
  tags: string[];
  notTags: string[];
  /** A Singapore day key, YYYY-MM-DD, or null. */
  from: string | null;
  /** A Singapore day key, YYYY-MM-DD, or null. */
  to: string | null;
}
