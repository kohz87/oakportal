import { writeAudit } from "@/lib/audit/write-audit";
import { countNoun } from "@/lib/labels/count-noun";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { NotFoundError } from "@/lib/errors";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { loadCompanyResourceIds } from "../audit-history/load-company-resource-ids";
import { AUDIT_EXPORT_SELECT } from "../audit-log/audit-select";
import { maskAuditRow } from "../audit-log/mask-audit-row";
import { companyHistoryWhere } from "./company-history-where";
import { requireHistoryExportAccess } from "./require-history-export-access";
import { AUDIT_EXPORT_CAP, historyExportSchema } from "./schemas";

// A company's history (its own rows, vault and e-signing events) for a CSV, newest first, at most AUDIT_EXPORT_CAP rows, with the
// active kind filter. ID numbers are masked and no before or after values leave. The export is itself audited (no values).
export async function exportCompanyHistory(ctx: Ctx, input: unknown) {
  const data = parseOrThrow(historyExportSchema, input);
  await requireHistoryExportAccess(ctx, "companies", "companies");
  const company = await getScopedDb(ctx).company.findFirst({ where: { id: data.id }, select: { name: true } });
  if (!company) throw new NotFoundError("Company not found.");
  const { documentIds, envelopeIds } = await loadCompanyResourceIds(ctx, data.id);
  return getScopedDb(ctx).$transaction(async (tx) => {
    const found = await tx.auditLog.findMany({
      where: companyHistoryWhere(data.id, documentIds, envelopeIds, data.kind),
      orderBy: [{ at: "desc" }, { id: "desc" }],
      take: AUDIT_EXPORT_CAP + 1,
      select: AUDIT_EXPORT_SELECT,
    });
    const truncated = found.length > AUDIT_EXPORT_CAP;
    const rows = found.slice(0, AUDIT_EXPORT_CAP).map(maskAuditRow);
    await writeAudit(tx, ctx, {
      action: "COMPANY_HISTORY_EXPORTED",
      resource: "companies",
      resourceId: data.id,
      summary: "Exported " + countNoun(rows.length, "history entry", "history entries") + " as CSV",
      after: { rows: rows.length, truncated, kind: data.kind ?? "all" },
    });
    return { rows, truncated, name: company.name };
  });
}
