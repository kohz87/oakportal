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
};
