const LABELS: Record<string, string> = {
  PORTAL: "Manual",
  CLIENT_LINK: "Client link",
  MCP: "Agent (MCP)",
  SCORE: "Score",
  SYSTEM: "System",
};

// Where a change came from, one wording everywhere (the audit log and a company's history). Only a portal change made in
// E-signing or Forms names that area (other channels keep their own name) when the resource is given; "Manual" is a change made in the portal.
// Unknown channels show their raw name.
export function auditChannelLabel(channel: string, resource = ""): string {
  const area = resource.toLowerCase();
  if (channel === "PORTAL" && area.includes("esigning")) return "E-signing";
  if (channel === "PORTAL" && area.includes("forms")) return "Forms";
  return LABELS[channel] ?? channel;
}
