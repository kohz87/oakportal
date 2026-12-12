import { Pill } from "@/components/ui";
import { auditChannelLabel } from "@/lib/labels/audit-channel-label";

// The "Through" cell (mockup): an agent (MCP) entry is a violet "Agent (MCP)" pill. A portal entry names the part of the
// portal it came from (E-signing, Documents) or reads Manual; other channels keep their label.
export function AuditThrough({ channel, kind }: { channel: string; kind?: string }) {
  if (channel === "MCP") return <Pill tone="violet">{auditChannelLabel(channel)}</Pill>;
  if (channel !== "PORTAL") return <>{auditChannelLabel(channel)}</>;
  if (kind === "sign") return <>E-signing</>;
  if (kind === "docs") return <>Documents</>;
  return <>Manual</>;
}
