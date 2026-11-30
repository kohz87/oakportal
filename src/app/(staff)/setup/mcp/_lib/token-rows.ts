import { tokenStatus } from "@/lib/mcp/token/token-status";
import { formatDate, formatDateTime } from "@/lib/time/format";
import { tokenStatusPill, type TokenStatusDisplay } from "./token-status-pill";

export interface TokenSourceRow {
  id: string;
  name: string;
  tokenPrefix: string;
  scopes: string[];
  createdAt: Date;
  expiresAt: Date | null;
  lastUsedAt: Date | null;
  revokedAt: Date | null;
}

export interface TokenDisplayRow {
  id: string;
  name: string;
  prefixText: string;
  toolCount: number;
  // True for the Score connection's token: its tools follow the switches, so a count would go stale.
  followsSwitches: boolean;
  created: string;
  expires: string;
  lastUsed: string;
  status: TokenStatusDisplay;
  canRevoke: boolean;
}

// The tokens table as the screen shows it. The token itself is never in these rows, only its prefix.
export function tokenRows(rows: readonly TokenSourceRow[], now: Date, scoreTokenId: string | null = null): TokenDisplayRow[] {
  return rows.map((row) => {
    const status = tokenStatus(row, now);
    return {
      id: row.id,
      name: row.name,
      prefixText: row.tokenPrefix + "•••••",
      toolCount: row.scopes.length,
      followsSwitches: scoreTokenId !== null && row.id === scoreTokenId,
      created: formatDate(row.createdAt),
      expires: row.expiresAt ? formatDate(row.expiresAt) : "No expiry",
      lastUsed: row.lastUsedAt ? formatDateTime(row.lastUsedAt) : "Never",
      status: tokenStatusPill(status),
      canRevoke: status === "ACTIVE",
    };
  });
}
