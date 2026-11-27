const LABELS: Record<string, string> = {
  PORTAL: "Manual",
  CLIENT_LINK: "Client link",
  MCP: "MCP",
  SCORE: "Score",
  SYSTEM: "System",
};

// The Source column's text, matching the source chips: E-signing and Forms by area, MCP by channel, and "Manual" for
// a change made in the portal. Unknown channels are shown as they are.
export function auditChannelLabel(channel: string, resource = ""): string {
  const area = resource.toLowerCase();
  if (area.includes("esigning")) return "E-signing";
  if (area.includes("forms")) return "Forms";
  return LABELS[channel] ?? channel;
}
