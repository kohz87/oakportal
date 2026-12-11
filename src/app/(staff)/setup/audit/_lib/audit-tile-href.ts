import { singaporeDayKey } from "@/lib/deadlines/singapore-day-key";
import { auditFilterSchema } from "@/server/audit-log/schemas";
import { auditHref } from "./audit-href";

export interface AuditTileFilter {
  channel?: "MCP" | "CLIENT_LINK";
  action?: string;
}

// A KPI tile's link to the audit page: only the tile's own filter and the day it counts from, so no current filter, sort or page carries over.
export function auditTileHref(tile: AuditTileFilter, since: Date): string {
  return auditHref("/setup/audit", auditFilterSchema.parse({ ...tile, from: singaporeDayKey(since) }));
}
