import { writeAudit } from "@/lib/audit/write-audit";
import { countNoun } from "@/lib/labels/count-noun";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { NotFoundError } from "@/lib/errors";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { auditKindWhere } from "../audit-history/audit-kind-where";
import { AUDIT_EXPORT_SELECT } from "../audit-log/audit-select";
import { maskAuditRow } from "../audit-log/mask-audit-row";
import { requireHistoryExportAccess } from "./require-history-export-access";
import { AUDIT_EXPORT_CAP, historyExportSchema } from "./schemas";

// A contact's history for a CSV, newest first, at most AUDIT_EXPORT_CAP rows. ID numbers in summaries are masked, no before or
// after values leave, and the export is itself audited (no values).
export async function exportContactHistory(ctx: Ctx, input: unknown) {
  const data = parseOrThrow(historyExportSchema, input);
  await requireHistoryExportAccess(ctx, "contacts", "contacts");
  const contact = await getScopedDb(ctx).contact.findFirst({ where: { id: data.id }, select: { fullName: true } });
  if (!contact) throw new NotFoundError("Contact not found.");
  return getScopedDb(ctx).$transaction(async (tx) => {
    const found = await tx.auditLog.findMany({
      where: { AND: [{ resource: "contacts", resourceId: data.id }, ...(data.kind ? [auditKindWhere(data.kind)] : [])] },
      orderBy: [{ at: "desc" }, { id: "desc" }],
      take: AUDIT_EXPORT_CAP + 1,
      select: AUDIT_EXPORT_SELECT,
    });
    const truncated = found.length > AUDIT_EXPORT_CAP;
    const rows = found.slice(0, AUDIT_EXPORT_CAP).map(maskAuditRow);
    await writeAudit(tx, ctx, {
      action: "CONTACT_HISTORY_EXPORTED",
      resource: "contacts",
      resourceId: data.id,
      summary: "Exported " + countNoun(rows.length, "history entry", "history entries") + " as CSV",
      after: { rows: rows.length, truncated },
    });
    return { rows, truncated, name: contact.fullName };
  });
}
