// The columns of the envelope list that sort it (table column keys, so also the ?sort= values). The signing count is
// worked out per envelope and does not sort.
export const ENVELOPE_SORT_KEYS = ["status", "title", "companyName", "sentAt", "createdAt", "completedAt"] as const;
