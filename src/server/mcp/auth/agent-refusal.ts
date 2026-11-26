import type { AgentAuthResult } from "./agent-auth-result";

// A refused call: the status and the sentence the agent sees.
export function agentRefusal(status: 401 | 403, message: string): AgentAuthResult {
  return { ok: false, status, message };
}
