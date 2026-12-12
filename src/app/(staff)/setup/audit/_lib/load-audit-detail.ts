import type { DiffRow } from "@/lib/audit-diff/types";
import { diffJson } from "@/lib/audit-diff/diff-json";
import type { Ctx } from "@/lib/ctx/types";
import { NotFoundError } from "@/lib/errors";
import { formatDateTime } from "@/lib/time/format";
import { getAuditEntry } from "@/server/audit-log/get-audit-entry";
import { auditChannelLabel } from "@/lib/labels/audit-channel-label";

export interface AuditDetailView {
  id: string;
  action: string;
  summary: string;
  time: string;
  actor: string;
  source: string;
  resource: string;
  resourceId: string | null;
  ip: string | null;
  rows: DiffRow[];
}

// One entry for the drawer, with its before and after snapshots reduced to redacted changes. Null when it does not exist.
export async function loadAuditDetail(ctx: Ctx, entryId: string): Promise<AuditDetailView | null> {
  try {
    const entry = await getAuditEntry(ctx, { entryId });
    return {
      id: entry.id,
      action: entry.action,
      summary: entry.summary,
      time: formatDateTime(entry.at),
      actor: entry.actorName,
      source: auditChannelLabel(entry.channel, entry.resource),
      resource: entry.resource,
      resourceId: entry.resourceId,
      ip: entry.ip,
      rows: diffJson(entry.before, entry.after),
    };
  } catch (err) {
    if (err instanceof NotFoundError) return null;
    throw err;
  }
}
