const LABELS: Record<string, string> = {
  PORTAL: "Portal",
  CLIENT_LINK: "Client link",
  MCP: "MCP",
  SCORE: "Score",
  SYSTEM: "System",
};

// The readable name of an audit channel. Unknown values are shown as they are.
export function auditChannelLabel(channel: string): string {
  return LABELS[channel] ?? channel;
}
