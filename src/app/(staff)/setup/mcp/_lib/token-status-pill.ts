import type { PillTone } from "@/components/ui";
import type { AgentTokenStatus } from "@/lib/mcp/token/token-status";

export interface TokenStatusDisplay {
  label: string;
  tone: PillTone;
}

const DISPLAY: Record<AgentTokenStatus, TokenStatusDisplay> = {
  ACTIVE: { label: "Active", tone: "green" },
  EXPIRED: { label: "Expired", tone: "grey" },
  REVOKED: { label: "Revoked", tone: "red" },
};

export function tokenStatusPill(status: AgentTokenStatus): TokenStatusDisplay {
  return DISPLAY[status];
}
