import { randomBytes } from "node:crypto";
import { hashAgentToken } from "./hash-agent-token";
import { AGENT_TOKEN_PREFIX, AGENT_TOKEN_RANDOM_BYTES, AGENT_TOKEN_VISIBLE_CHARS } from "./agent-token-format";

export interface BuiltAgentToken {
  /** Shown once, when it is created. */
  token: string;
  /** The first characters, kept in clear so a person can tell tokens apart. */
  prefix: string;
  /** What the database stores for lookup. */
  hash: string;
}

export function buildAgentToken(): BuiltAgentToken {
  const token = AGENT_TOKEN_PREFIX + randomBytes(AGENT_TOKEN_RANDOM_BYTES).toString("base64url");
  return {
    token,
    prefix: token.slice(0, AGENT_TOKEN_VISIBLE_CHARS),
    hash: hashAgentToken(token),
  };
}
