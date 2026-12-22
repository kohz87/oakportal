import type { z } from "zod";
import { PermissionError } from "@/lib/errors";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { hasPermission } from "@/lib/permissions/has-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { auditResourceWhere } from "./audit-resource-where";
import { listAuditForResourceSchema } from "./schemas";

export type CountAuditForResourceInput = z.input<typeof listAuditForResourceSchema>;

// How many rows listAuditForResource would list for the same resource and kind, over all pages. Same permission rule.
export async function countAuditForResource(ctx: Ctx, input: CountAuditForResourceInput): Promise<number> {
  const data = parseOrThrow(listAuditForResourceSchema, input);
  const allowed = (await hasPermission(ctx, "audit", "read")) || (await hasPermission(ctx, data.resource, "read"));
  if (!allowed) throw new PermissionError("You do not have permission to read the history of " + data.resource + ".");
  return getScopedDb(ctx).auditLog.count({ where: auditResourceWhere(data) });
}
