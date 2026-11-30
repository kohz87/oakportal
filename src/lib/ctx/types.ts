export type Ctx = {
  userId: string | null;
  workspaceId: string;
  roleId: string | null;
  actor: "person" | "agent" | "system";
  channel: "portal" | "client-link" | "mcp" | "score" | "system";
  actorName?: string;
  sessionId?: string;
  linkId?: string;
  ip?: string;
  // Set only by runMcpTool for a kind "act" tool; equals that tool's name. A guard that refuses agents lets exactly this ctx through.
  agentAct?: string;
};
