import { Pill } from "@/components/ui";
import { auditChannelLabel } from "@/lib/labels/audit-channel-label";

// The "Through" cell: an agent (MCP) entry is a violet "via MCP" pill (mockup), anything else is plain text.
export function AuditThrough({ channel }: { channel: string }) {
  return channel === "MCP" ? <Pill tone="violet">via MCP</Pill> : <>{auditChannelLabel(channel)}</>;
}
