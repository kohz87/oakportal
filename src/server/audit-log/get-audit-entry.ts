import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { NotFoundError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { maskAuditRow } from "./mask-audit-row";
import { AUDIT_LIST_SELECT } from "./audit-select";
import { auditEntryIdSchema } from "./schemas";

// One audit entry with its before and after snapshots and the request IP. ID numbers are masked here; the caller still redacts secret keys before display.
export async function getAuditEntry(ctx: Ctx, input: unknown) {
  const { entryId } = parseOrThrow(auditEntryIdSchema, input);
  await requirePermission(ctx, "audit", "read");
  const row = await getScopedDb(ctx).auditLog.findFirst({
    where: { id: entryId },
    select: { ...AUDIT_LIST_SELECT, before: true, after: true, ip: true },
  });
  if (!row) throw new NotFoundError("Audit entry not found.");
  return maskAuditRow(row);
}
