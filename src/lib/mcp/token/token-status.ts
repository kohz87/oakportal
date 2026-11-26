export type AgentTokenStatus = "ACTIVE" | "REVOKED" | "EXPIRED";

// A token is revoked once revokedAt is set; otherwise it is expired after expiresAt, and active before that.
export function tokenStatus(row: { revokedAt: Date | null; expiresAt: Date | null }, now: Date): AgentTokenStatus {
  if (row.revokedAt) return "REVOKED";
  if (row.expiresAt && row.expiresAt.getTime() <= now.getTime()) return "EXPIRED";
  return "ACTIVE";
}
