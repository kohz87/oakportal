const LABELS: Record<string, string> = {
  PORTAL: "Portal",
  CLIENT_LINK: "Client link",
  MCP: "Agent (MCP)",
  SCORE: "Score",
  SYSTEM: "System",
};

// Where a change came from. Unknown channels show their raw name.
export function auditChannelLabel(channel: string): string {
  return LABELS[channel] ?? channel;
}
