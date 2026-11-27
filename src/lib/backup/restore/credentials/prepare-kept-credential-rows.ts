import type { BackupRow } from "../restore-types";

// The rows of the models a restore never deletes (AgentToken, McpToolSetting, ScoreConnection) are only added when missing, and
// a missing row must not bring access back: tokens come back revoked, tool switches off, the Score connection disconnected
// and without a token. Rows that exist now win (they are never overwritten), so a live token keeps its live state.
export function prepareKeptCredentialRows(rows: Record<string, BackupRow[]>, nowIso: string): void {
  for (const row of rows.AgentToken ?? []) row.revokedAt = row.revokedAt ?? nowIso;
  for (const row of rows.McpToolSetting ?? []) row.enabled = false;
  for (const row of rows.ScoreConnection ?? []) {
    row.status = "DISCONNECTED";
    row.tokenId = null;
    row.connectedAt = null;
  }
}
