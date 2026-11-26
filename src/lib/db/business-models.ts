// Models that hold workspace data. getScopedDb() adds workspaceId to every query on these.
// Other models (User, Session, Membership, Role permissions, Job runs) are not business data and are used raw.
export const BUSINESS_MODELS = ["AuditLog", "Proposal", "Connector", "StoredFile", "OutboxEmail", "Role"] as const;

export type BusinessModel = (typeof BUSINESS_MODELS)[number];
