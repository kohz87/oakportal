import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { buildAuditWhere } from "./build-audit-where";
import { maskAuditRow } from "./mask-audit-row";
import { AUDIT_LIST_SELECT } from "./audit-select";
import { auditFilterSchema, type AuditListInput } from "./schemas";

// One page of the workspace audit log, newest first, with the filters applied.
export async function listAuditLog(ctx: Ctx, input: AuditListInput) {
  const filter = parseOrThrow(auditFilterSchema, input);
  await requirePermission(ctx, "audit", "read");
  const where = buildAuditWhere(filter);
  const scoped = getScopedDb(ctx);
  const [total, rows] = await Promise.all([
    scoped.auditLog.count({ where }),
    scoped.auditLog.findMany({
      where,
      orderBy: [{ at: "desc" }, { id: "desc" }],
      skip: (filter.page - 1) * filter.pageSize,
      take: filter.pageSize,
      select: AUDIT_LIST_SELECT,
    }),
  ]);
  return {
    rows: rows.map(maskAuditRow),
    total,
    page: filter.page,
    pageSize: filter.pageSize,
    pageCount: Math.max(1, Math.ceil(total / filter.pageSize)),
  };
}
