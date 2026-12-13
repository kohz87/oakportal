// The columns of the envelope list that sort it (table column keys, so also the ?sort= values). createdAt is the default order.
// Signatures, next reminder and documents do not sort: they are worked out per envelope.
export const ENVELOPE_SORT_KEYS = ["status", "title", "companyName", "lastActivity", "expiresAt", "stageAt", "createdAt"] as const;
