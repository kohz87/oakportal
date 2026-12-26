import { getScopedDb } from "@/lib/db/scoped";
import type { Ctx } from "@/lib/ctx/types";
import { NotFoundError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { repairOldConversion } from "@/lib/templates/old-conversion/repair-old-conversion";

// One live template with its editor JSON, without the mistakes of an old conversion (repair-old-conversion.ts), or NotFoundError.
export async function getTemplate(ctx: Ctx, id: string) {
  await requirePermission(ctx, "templates", "read");
  const row = await getScopedDb(ctx).documentTemplate.findFirst({ where: { id, deletedAt: null } });
  if (!row) throw new NotFoundError("Template not found.");
  return { ...row, contentJson: repairOldConversion(row.contentJson) };
}
