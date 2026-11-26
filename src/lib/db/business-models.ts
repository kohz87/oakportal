// Models that hold workspace data. getScopedDb() adds workspaceId to every query on these.
// Identity models (User, Session, Membership, Workspace, RolePermission, PasswordResetToken, JobRun)
// are not reachable through getScopedDb; they are used raw inside the allowed folders only.
export const BUSINESS_MODELS = ["AuditLog", "Proposal", "Connector", "StoredFile", "OutboxEmail", "Role"] as const;

export type BusinessModel = (typeof BUSINESS_MODELS)[number];
