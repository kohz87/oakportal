import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { NotFoundError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { restoreRecordSchema } from "./schemas";

// Takes a deleted generated document back out of the bin.
export async function restoreGeneratedDocument(ctx: Ctx, input: unknown) {
  const { id } = parseOrThrow(restoreRecordSchema, input);
  await requirePermission(ctx, "generation", "update");
  return getScopedDb(ctx).$transaction(async (tx) => {
    const before = await tx.generatedDocument.findFirst({ where: { id, deletedAt: { not: null } } });
    if (!before) throw new NotFoundError("Deleted document not found.");
    await tx.generatedDocument.update({ where: { id }, data: { deletedAt: null } });
    await writeAudit(tx, ctx, {
      action: "GENERATED_DOCUMENT_RESTORED",
      resource: "generation",
      resourceId: id,
      summary: "Restored document " + before.title,
    });
    return { id };
  });
}
