import { AGENT_TOKEN_PREFIX } from "@/lib/mcp/token/agent-token-format";

const BEARER = /^Bearer\s+(\S+)$/i;

// The agent token from an Authorization header, or null when the header is missing, is not Bearer, or the token lacks the prefix.
export function parseBearerToken(header: string | null): string | null {
  if (!header) return null;
  const match = BEARER.exec(header.trim());
  if (!match?.[1]) return null;
  return match[1].startsWith(AGENT_TOKEN_PREFIX) ? match[1] : null;
}
