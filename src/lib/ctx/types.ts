export type Ctx = {
  userId: string;
  workspaceId: string;
  roleId: string;
  actor: "person" | "agent" | "system";
  channel: "portal" | "client-link" | "mcp" | "score" | "system";
  ip?: string;
};
