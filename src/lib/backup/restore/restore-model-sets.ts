import { backupModelNames } from "../backup-models";

// Credential models a restore never deletes (a revoked or rotated one must stay so). Only missing rows are added back, revoked or off.
// Parents first: AgentToken, then the Score connection that points at one.
export const KEPT_CREDENTIAL_MODELS: readonly string[] = ["AgentToken", "McpToolSetting", "ScoreConnection"];

// Models whose current rows stay as they are. Only the backup's rows that are missing are added back.
// Role: Membership and RolePermission (neither is in a backup) point at it, so replacing roles would fail or strip permissions.
// AuditLog: the history is never erased by a restore; the restore adds its own entry.
export const MERGE_MODELS: readonly string[] = ["Role", "AuditLog", ...KEPT_CREDENTIAL_MODELS];

// Merge models that other restored tables point at must go in before them; the audit log goes in last.
export const MERGE_FIRST: readonly string[] = ["Role", ...KEPT_CREDENTIAL_MODELS];
export const MERGE_LAST: readonly string[] = ["AuditLog"];

// Models a restore replaces: everything a backup holds except the merge models.
export const REPLACED_MODELS: readonly string[] = backupModelNames().filter((model) => !MERGE_MODELS.includes(model));
