import { writeAudit } from "@/lib/audit/write-audit";
import { countNoun } from "@/lib/labels/count-noun";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { buildAuditWhere } from "./build-audit-where";
import { maskAuditRow } from "./mask-audit-row";
import { AUDIT_EXPORT_SELECT } from "./audit-select";
import { auditExportSchema } from "./schemas";

export const AUDIT_EXPORT_LIMIT = 5000;

// The filtered audit entries for a CSV download, newest first, capped at AUDIT_EXPORT_LIMIT. The export itself is
// audited, so the log shows who took a copy and how many rows it held.
export async function exportAuditLog(ctx: Ctx, input: unknown) {
  const filter = parseOrThrow(auditExportSchema, input);
  await requirePermission(ctx, "audit", "read");
  return getScopedDb(ctx).$transaction(async (tx) => {
    const found = await tx.auditLog.findMany({
      where: buildAuditWhere(filter),
      orderBy: [{ at: "desc" }, { id: "desc" }],
      take: AUDIT_EXPORT_LIMIT + 1,
      select: AUDIT_EXPORT_SELECT,
    });
    const truncated = found.length > AUDIT_EXPORT_LIMIT;
    const rows = found.slice(0, AUDIT_EXPORT_LIMIT).map(maskAuditRow);
    await writeAudit(tx, ctx, {
      action: "AUDIT_EXPORTED",
      resource: "audit",
      summary: "Exported " + countNoun(rows.length, "audit entry", "audit entries") + " as CSV",
      after: { rows: rows.length, truncated, channel: filter.channel, from: filter.from, to: filter.to },
    });
    return { rows, truncated };
  });
}
