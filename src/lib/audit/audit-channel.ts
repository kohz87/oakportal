import type { AuditChannel } from "@/generated/prisma/client";
import type { Ctx } from "@/lib/ctx/types";

const CHANNELS: Record<Ctx["channel"], AuditChannel> = {
  portal: "PORTAL",
  "client-link": "CLIENT_LINK",
  mcp: "MCP",
  score: "SCORE",
  system: "SYSTEM",
};

export function auditChannel(channel: Ctx["channel"]): AuditChannel {
  return CHANNELS[channel];
}
