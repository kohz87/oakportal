import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { NotFoundError, PermissionError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { ssicIdSchema } from "./schemas";

// Hides a code from the picker and from new use. Archiving an archived code writes nothing. Companies keep their code.
export async function archiveSsicCode(ctx: Ctx, input: unknown): Promise<{ id: string }> {
  const { ssicId } = parseOrThrow(ssicIdSchema, input);
  if (ctx.actor === "agent") throw new PermissionError("Agents cannot change the SSIC list.");
  await requirePermission(ctx, "catalog", "delete");
  await getScopedDb(ctx).$transaction(async (tx) => {
    const row = await tx.ssicCode.findFirst({ where: { id: ssicId } });
    if (!row) throw new NotFoundError("SSIC code not found.");
    if (row.archivedAt) return;
    await tx.ssicCode.update({ where: { id: ssicId }, data: { archivedAt: new Date() } });
    await writeAudit(tx, ctx, {
      action: "SSIC_CODE_ARCHIVED",
      resource: "catalog",
      resourceId: ssicId,
      summary: "Archived SSIC code " + row.code,
      before: { archived: false },
      after: { archived: true },
    });
  });
  return { id: ssicId };
}
