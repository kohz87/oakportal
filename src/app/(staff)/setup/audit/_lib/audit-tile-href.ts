import { singaporeDayKey } from "@/lib/deadlines/singapore-day-key";
import { auditFilterSchema } from "@/server/audit-log/schemas";
import { auditHref } from "./audit-href";

export interface AuditTileFilter {
  channel?: "MCP" | "CLIENT_LINK";
  action?: string;
  // The last day counted (YYYY-MM-DD), for a tile that counts one day.
  to?: string;
}

// A KPI tile's link to the audit page: only the tile's own filter and the days it counts, so no current filter, sort or page carries over.
export function auditTileHref(tile: AuditTileFilter, since: Date): string {
  return auditHref("/setup/audit", auditFilterSchema.parse({ ...tile, from: singaporeDayKey(since) }));
}
