import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { NotFoundError, PermissionError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { ssicIdSchema } from "./schemas";

// Puts an archived code back in the picker. A code that is not archived writes nothing.
export async function restoreSsicCode(ctx: Ctx, input: unknown): Promise<{ id: string }> {
  const { ssicId } = parseOrThrow(ssicIdSchema, input);
  if (ctx.actor === "agent") throw new PermissionError("Agents cannot change the SSIC list.");
  await requirePermission(ctx, "catalog", "update");
  await getScopedDb(ctx).$transaction(async (tx) => {
    const row = await tx.ssicCode.findFirst({ where: { id: ssicId } });
    if (!row) throw new NotFoundError("SSIC code not found.");
    if (!row.archivedAt) return;
    await tx.ssicCode.update({ where: { id: ssicId }, data: { archivedAt: null } });
    await writeAudit(tx, ctx, {
      action: "SSIC_CODE_RESTORED",
      resource: "catalog",
      resourceId: ssicId,
      summary: "Restored SSIC code " + row.code,
      before: { archived: true },
      after: { archived: false },
    });
  });
  return { id: ssicId };
}
