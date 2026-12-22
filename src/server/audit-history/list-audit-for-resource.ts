import type { z } from "zod";
import { PermissionError } from "@/lib/errors";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { hasPermission } from "@/lib/permissions/has-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { maskAuditRow } from "../audit-log/mask-audit-row";
import { classifyAuditKind } from "./classify-audit-kind";
import { auditOrderBy } from "../audit-log/audit-order-by";
import { auditResourceWhere } from "./audit-resource-where";
import { listAuditForResourceSchema } from "./schemas";

export type ListAuditForResourceInput = z.input<typeof listAuditForResourceSchema>;

// One page of the audit rows of one resource, newest first unless a sort is given (then that column, newest first among equals). Needs audit read, or read on the resource itself.
export async function listAuditForResource(ctx: Ctx, input: ListAuditForResourceInput) {
  const data = parseOrThrow(listAuditForResourceSchema, input);
  const allowed =
    (await hasPermission(ctx, "audit", "read")) || (await hasPermission(ctx, data.resource, "read"));
  if (!allowed) throw new PermissionError("You do not have permission to read the history of " + data.resource + ".");
  const rows = await getScopedDb(ctx).auditLog.findMany({
    where: auditResourceWhere(data),
    orderBy: auditOrderBy(data.sort),
    skip: (data.page - 1) * data.limit,
    take: data.limit,
    select: {
      id: true,
      at: true,
      actorType: true,
      actorName: true,
      channel: true,
      action: true,
      summary: true,
      before: true,
      after: true,
    },
  });
  return rows.map((row) => ({ ...maskAuditRow(row), kind: classifyAuditKind(row) }));
}
